import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CLOUDFLARE_WORKFLOW_ATTEMPT, CLOUDFLARE_WORKFLOW_RETRIES_BACKOFF, CLOUDFLARE_WORKFLOW_RETRIES_DELAY, CLOUDFLARE_WORKFLOW_RETRIES_LIMIT, CLOUDFLARE_WORKFLOW_TIMEOUT, CODE_FUNCTION_NAME } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { _INTERNAL_captureOptionsSetByUser, captureException, checkOrSetAlreadyCaught, flush, getCurrentScope, isError, startSpan, withIsolationScope, withScope } from "@bugtrack/core";
import { setAsyncLocalStorageAsyncContextStrategyForWorker } from "./utils/asyncContextStrategy.js";
import { flushAndDispose, getOriginalWaitUntil } from "./flush.js";
import { markAsInstrumented } from "./instrument.js";
import { instrumentEnv } from "./instrumentations/worker/instrumentEnv.js";
import { addCloudResourceContext } from "./scope-utils.js";
import { init } from "./sdk.js";
import { getRuntimeContext, instrumentContext } from "./utils/instrumentContext.js";
import { getInvocationState } from "./utils/invocationContext.js";
import { withInvocationIsolationScope } from "./utils/invocationScope.js";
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
	return isError(error) && (error.name === "NonRetryableError" || String(error.message).startsWith("NonRetryableError"));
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
		const scopeForStep = getCurrentScope();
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
			return withIsolationScope(this._isolationScope, () => {
				const invocationState = getInvocationState();
				if (invocationState) invocationState.flushPointReached = false;
				return startSpan({
					name,
					scope: scopeForStep,
					attributes: {
						[BUGTRACK_OP]: FUNCTION,
						[CODE_FUNCTION_NAME]: name,
						"workflow.step.name": name,
						[CLOUDFLARE_WORKFLOW_TIMEOUT]: config?.timeout,
						[CLOUDFLARE_WORKFLOW_RETRIES_BACKOFF]: config?.retries?.backoff,
						[CLOUDFLARE_WORKFLOW_RETRIES_DELAY]: typeof config?.retries?.delay === "function" ? void 0 : config?.retries?.delay,
						[CLOUDFLARE_WORKFLOW_RETRIES_LIMIT]: config?.retries?.limit,
						[CLOUDFLARE_WORKFLOW_ATTEMPT]: attempt,
						[BUGTRACK_ORIGIN]: "auto.faas.cloudflare.workflow",
						[BUGTRACK_SEGMENT_NAME_SOURCE]: "task"
					}
				}, async (span) => {
					try {
						const result = await userCallback(...args);
						span.setStatus({ code: 1 });
						return result;
					} catch (error) {
						if (isFinalAttempt || isNonRetryableError(error)) {
							captureException(error, { mechanism: {
								handled: true,
								type: "auto.faas.cloudflare.workflow"
							} });
							capturedByCallback = true;
						}
						throw error;
					}
				}).then((result) => {
					this._waitUntil(withScope(scopeForStep, () => flush(2e3)));
					return result;
				}, (error) => {
					this._waitUntil(withScope(scopeForStep, () => flush(2e3)));
					throw error;
				});
			});
		};
		let stepResult;
		if (config) stepResult = rollbackOptions ? this._step.do(name, config, instrumentedCallback, rollbackOptions) : this._step.do(name, config, instrumentedCallback);
		else stepResult = rollbackOptions ? this._step.do(name, instrumentedCallback, rollbackOptions) : this._step.do(name, instrumentedCallback);
		return stepResult.catch((error) => {
			if (capturedByCallback) checkOrSetAlreadyCaught(error);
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
		const context = instrumentContext(ctx);
		const options = _INTERNAL_captureOptionsSetByUser(optionsCallback(env) || {});
		args[0] = getRuntimeContext(ctx);
		args[1] = instrumentEnv(env, options);
		const instance = Reflect.construct(target, args, newTarget);
		Object.defineProperty(instance, "ctx", {
			value: context,
			writable: true,
			enumerable: true,
			configurable: true
		});
		return new Proxy(instance, { get(obj, prop, receiver) {
			if (prop === "run") return async function(event, step) {
				setAsyncLocalStorageAsyncContextStrategyForWorker();
				return withInvocationIsolationScope(async (isolationScope) => {
					const waitUntil = getOriginalWaitUntil(context).bind(context);
					const client = init({
						...options,
						ctx: context,
						enableDedupe: false
					});
					isolationScope.setClient(client);
					addCloudResourceContext(isolationScope);
					return withScope(async (scope) => {
						const propagationContext = await propagationContextFromInstanceId(event.instanceId);
						scope.setPropagationContext(propagationContext);
						try {
							return await obj.run.call(obj, event, new WrappedWorkflowStep(event.instanceId, options, step, waitUntil, isolationScope));
						} catch (error) {
							captureException(error, { mechanism: {
								handled: false,
								type: "auto.faas.cloudflare.workflow"
							} });
							throw error;
						} finally {
							waitUntil(flushAndDispose(client));
						}
					});
				}, context);
			};
			return Reflect.get(obj, prop, receiver);
		} });
	} });
	markAsInstrumented(InstrumentedClass);
	return InstrumentedClass;
}
export { deterministicTraceIdFromInstanceId, instrumentWorkflowWithBugTrack };

//# sourceMappingURL=workflows.js.map