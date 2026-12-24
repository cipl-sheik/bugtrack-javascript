let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_asyncContextStrategy = require("./utils/asyncContextStrategy.js");
const require_flush = require("./flush.js");
const require_instrument = require("./instrument.js");
const require_instrumentEnv = require("./instrumentations/worker/instrumentEnv.js");
const require_scope_utils = require("./scope-utils.js");
const require_sdk = require("./sdk.js");
const require_instrumentContext = require("./utils/instrumentContext.js");
const require_invocationContext = require("./utils/invocationContext.js");
const require_invocationScope = require("./utils/invocationScope.js");
// src/workflows.ts
const UUID_REGEX = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
/**
* Hashes a string to a UUID using SHA-1.
*/
async function deterministicTraceIdFromInstanceId(instanceId) {
	const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(instanceId));
	return Array.from(new Uint8Array(buf)).slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function propagationContextFromInstanceId(instanceId) {
	const traceId = UUID_REGEX.test(instanceId) ? instanceId.replace(/-/g, "") : await deterministicTraceIdFromInstanceId(instanceId);
	return {
		traceId,
		sampleRand: parseInt(traceId.slice(-4), 16) / 65535
	};
}
function isNonRetryableError(error) {
	return (0, _bugtrack_core.isError)(error) && (error.name === "NonRetryableError" || String(error.message).startsWith("NonRetryableError"));
}
var WrappedWorkflowStep = class {
	constructor(_instanceId, _options, _step, _waitUntil, _isolationScope) {
		this._instanceId = _instanceId;
		this._options = _options;
		this._step = _step;
		this._waitUntil = _waitUntil;
		this._isolationScope = _isolationScope;
	}
	async do(name, configOrCallback, callbackOrRollback, maybeRollback) {
		const scopeForStep = (0, _bugtrack_core.getCurrentScope)();
		const hasConfig = typeof configOrCallback !== "function";
		const config = hasConfig ? configOrCallback : void 0;
		const userCallback = hasConfig ? callbackOrRollback : configOrCallback;
		const rollbackOptions = hasConfig ? maybeRollback : callbackOrRollback;
		let capturedByCallback = false;
		const instrumentedCallback = async (...args) => {
			const stepContext = args[0];
			const attempt = stepContext?.attempt;
			const retryLimit = stepContext?.config?.retries?.limit;
			const isFinalAttempt = !(typeof attempt === "number" && typeof retryLimit === "number") || attempt > retryLimit;
			return (0, _bugtrack_core.withIsolationScope)(this._isolationScope, () => {
				const invocationState = require_invocationContext.getInvocationState();
				if (invocationState) invocationState.flushPointReached = false;
				return (0, _bugtrack_core.startSpan)({
					name,
					scope: scopeForStep,
					attributes: {
						[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
						[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: name,
						"workflow.step.name": name,
						[_bugtrack_conventions_attributes.CLOUDFLARE_WORKFLOW_TIMEOUT]: config?.timeout,
						[_bugtrack_conventions_attributes.CLOUDFLARE_WORKFLOW_RETRIES_BACKOFF]: config?.retries?.backoff,
						[_bugtrack_conventions_attributes.CLOUDFLARE_WORKFLOW_RETRIES_DELAY]: typeof config?.retries?.delay === "function" ? void 0 : config?.retries?.delay,
						[_bugtrack_conventions_attributes.CLOUDFLARE_WORKFLOW_RETRIES_LIMIT]: config?.retries?.limit,
						[_bugtrack_conventions_attributes.CLOUDFLARE_WORKFLOW_ATTEMPT]: attempt,
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.faas.cloudflare.workflow",
						[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "task"
					}
				}, async (span) => {
					try {
						const result = await userCallback(...args);
						span.setStatus({ code: 1 });
						return result;
					} catch (error) {
						if (isFinalAttempt || isNonRetryableError(error)) {
							(0, _bugtrack_core.captureException)(error, { mechanism: {
								handled: true,
								type: "auto.faas.cloudflare.workflow"
							} });
							capturedByCallback = true;
						}
						throw error;
					}
				}).then((result) => {
					this._waitUntil((0, _bugtrack_core.withScope)(scopeForStep, () => (0, _bugtrack_core.flush)(2e3)));
					return result;
				}, (error) => {
					this._waitUntil((0, _bugtrack_core.withScope)(scopeForStep, () => (0, _bugtrack_core.flush)(2e3)));
					throw error;
				});
			});
		};
		let stepResult;
		if (config) stepResult = rollbackOptions ? this._step.do(name, config, instrumentedCallback, rollbackOptions) : this._step.do(name, config, instrumentedCallback);
		else stepResult = rollbackOptions ? this._step.do(name, instrumentedCallback, rollbackOptions) : this._step.do(name, instrumentedCallback);
		return stepResult.catch((error) => {
			if (capturedByCallback) (0, _bugtrack_core.checkOrSetAlreadyCaught)(error);
			throw error;
		});
	}
	async sleep(name, duration) {
		return this._step.sleep(name, duration);
	}
	async sleepUntil(name, timestamp) {
		return this._step.sleepUntil(name, timestamp);
	}
	async waitForEvent(name, options) {
		return this._step.waitForEvent(name, options);
	}
};
/**
* Instruments a Cloudflare Workflow class with BugTrack.
*
* @example
* ```typescript
* const InstrumentedWorkflow = instrumentWorkflowWithBugTrack(
*   (env) => ({ dsn: env.BUGTRACK_DSN }),
*   MyWorkflowClass
* );
*
* export default InstrumentedWorkflow;
* ```
*
* @param optionsCallback - Function that returns BugTrack options to initialize BugTrack
* @param WorkflowClass - The workflow class to instrument
* @returns Instrumented workflow class with the same interface
*/
function instrumentWorkflowWithBugTrack(optionsCallback, WorkFlowClass) {
	const InstrumentedClass = new Proxy(WorkFlowClass, { construct(target, args, newTarget) {
		const [ctx, env] = args;
		const context = require_instrumentContext.instrumentContext(ctx);
		const options = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(optionsCallback(env) || {});
		args[0] = require_instrumentContext.getRuntimeContext(ctx);
		args[1] = require_instrumentEnv.instrumentEnv(env, options);
		const instance = Reflect.construct(target, args, newTarget);
		Object.defineProperty(instance, "ctx", {
			value: context,
			writable: true,
			enumerable: true,
			configurable: true
		});
		return new Proxy(instance, { get(obj, prop, receiver) {
			if (prop === "run") return async function(event, step) {
				require_asyncContextStrategy.setAsyncLocalStorageAsyncContextStrategyForWorker();
				return require_invocationScope.withInvocationIsolationScope(async (isolationScope) => {
					const waitUntil = require_flush.getOriginalWaitUntil(context).bind(context);
					const client = require_sdk.init({
						...options,
						ctx: context,
						enableDedupe: false
					});
					isolationScope.setClient(client);
					require_scope_utils.addCloudResourceContext(isolationScope);
					return (0, _bugtrack_core.withScope)(async (scope) => {
						const propagationContext = await propagationContextFromInstanceId(event.instanceId);
						scope.setPropagationContext(propagationContext);
						try {
							return await obj.run.call(obj, event, new WrappedWorkflowStep(event.instanceId, options, step, waitUntil, isolationScope));
						} catch (error) {
							(0, _bugtrack_core.captureException)(error, { mechanism: {
								handled: false,
								type: "auto.faas.cloudflare.workflow"
							} });
							throw error;
						} finally {
							waitUntil(require_flush.flushAndDispose(client));
						}
					});
				}, context);
			};
			return Reflect.get(obj, prop, receiver);
		} });
	} });
	require_instrument.markAsInstrumented(InstrumentedClass);
	return InstrumentedClass;
}
exports.deterministicTraceIdFromInstanceId = deterministicTraceIdFromInstanceId;
exports.instrumentWorkflowWithBugTrack = instrumentWorkflowWithBugTrack;

//# sourceMappingURL=workflows.js.map