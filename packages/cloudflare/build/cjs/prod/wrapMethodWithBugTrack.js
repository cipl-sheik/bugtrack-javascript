let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_flush = require("./flush.js");
const require_instrument = require("./instrument.js");
const require_sdk = require("./sdk.js");
const require_cloudflareTrace = require("./utils/cloudflareTrace.js");
const require_invocationContext = require("./utils/invocationContext.js");
const require_invocationScope = require("./utils/invocationScope.js");
const require_rpcMeta = require("./utils/rpcMeta.js");
const require_traceLinks = require("./utils/traceLinks.js");
// src/wrapMethodWithBugTrack.ts
/**
* Resolves uninstrumented DO storage for the current invocation.
* Prefer `thisArg.ctx` (the live Durable Object instance) over the context captured at
* construction time to avoid cross-DO I/O errors in the same isolate.
*/
function resolveOriginalStorage(context, thisArg) {
	if ((0, _bugtrack_core.isObjectLike)(thisArg) && "ctx" in thisArg) {
		const doCtx = thisArg.ctx;
		if (doCtx?.originalStorage) return doCtx.originalStorage;
	}
	if (context && "originalStorage" in context && context.originalStorage) return context.originalStorage;
}
/**
* Wraps a method with BugTrack error tracking and optional tracing.
* Supports starting new traces and linking to previous invocations via Durable Object storage.
*
* @param wrapperOptions - The options for the wrapper.
* @param handler - The method to wrap.
* @param callback - The callback to call.
* @param noMark - Whether to mark the method as instrumented.
* @returns The wrapped method.
*/
function wrapMethodWithBugTrack(wrapperOptions, handler, callback, noMark) {
	return require_instrument.ensureInstrumented(handler, (original) => new Proxy(original, { apply(target, thisArg, rawArgs) {
		const { startNewTrace, origin } = wrapperOptions;
		let args = rawArgs;
		let rpcMeta;
		if (wrapperOptions.spanOp === "rpc") {
			const extracted = require_rpcMeta.extractRpcMeta(rawArgs);
			args = extracted.args;
			rpcMeta = extracted.rpcMeta;
		}
		const spanName = typeof wrapperOptions.spanName === "function" ? wrapperOptions.spanName(rpcMeta) : wrapperOptions.spanName;
		const wrappedFunction = (scope) => {
			const context = wrapperOptions.context;
			const invocationState = require_invocationContext.getInvocationState();
			const waitUntil = invocationState ? require_invocationContext.getInvocationWaitUntil(invocationState) : context ? require_flush.getOriginalWaitUntil(context)?.bind(context) : void 0;
			const storage = resolveOriginalStorage(context, thisArg);
			let scopeClient = scope.getClient();
			if (startNewTrace || !scopeClient?.getTransport()) {
				const client = require_sdk.init({
					...wrapperOptions.options,
					ctx: context
				});
				scope.setClient(client);
				scopeClient = client;
			}
			const clientToDispose = scopeClient;
			const methodName = spanName || "unknown";
			const teardown = async () => {
				if (startNewTrace && storage) require_traceLinks.storeSpanContext(storage, methodName);
				await require_flush.flushAndDispose(clientToDispose);
			};
			const onFulfilled = (res) => {
				waitUntil?.(teardown());
				return res;
			};
			const captureAndRethrow = (e) => {
				(0, _bugtrack_core.captureException)(e, { mechanism: {
					type: origin,
					handled: false
				} });
				throw e;
			};
			const onRejected = (e) => {
				try {
					return captureAndRethrow(e);
				} finally {
					waitUntil?.(teardown());
				}
			};
			require_cloudflareTrace.continueCloudflareTrace(context);
			if (!spanName) try {
				if (callback) callback(...args);
				const result = Reflect.apply(target, thisArg, args);
				if ((0, _bugtrack_core.isThenable)(result)) return result.then(onFulfilled, onRejected);
				else return onFulfilled(result);
			} catch (e) {
				return onRejected(e);
			}
			const attributes = wrapperOptions.spanOp ? {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: wrapperOptions.spanOp,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: origin,
				...wrapperOptions.spanOp === _bugtrack_conventions_op.FUNCTION && { [_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: methodName }
			} : {};
			const executeSpan = () => {
				return (0, _bugtrack_core.startSpan)({
					name: methodName,
					attributes
				}, (span) => {
					if (startNewTrace && storage) {
						const storedContext = require_traceLinks.getStoredSpanContext(storage, methodName);
						if (storedContext) {
							span.addLinks(require_traceLinks.buildSpanLinks(storedContext));
							const sampledFlag = storedContext.sampled ? "1" : "0";
							span.setAttribute("bugtrack.previous_trace", `${storedContext.traceId}-${storedContext.spanId}-${sampledFlag}`);
						}
					}
					try {
						const result = Reflect.apply(target, thisArg, args);
						if ((0, _bugtrack_core.isThenable)(result)) return result.then(void 0, captureAndRethrow);
						return result;
					} catch (e) {
						return captureAndRethrow(e);
					}
				});
			};
			const runWithTeardown = (run) => {
				let out;
				try {
					out = run();
				} catch (e) {
					waitUntil?.(teardown());
					throw e;
				}
				if ((0, _bugtrack_core.isThenable)(out)) return out.then((res) => {
					waitUntil?.(teardown());
					return res;
				}, (e) => {
					waitUntil?.(teardown());
					throw e;
				});
				waitUntil?.(teardown());
				return out;
			};
			if (rpcMeta) return runWithTeardown(() => (0, _bugtrack_core.continueTrace)({
				bugtrackTrace: rpcMeta["bugtrack-trace"] || "",
				baggage: rpcMeta.baggage || ""
			}, () => {
				require_cloudflareTrace.continueCloudflareTrace(context);
				return executeSpan();
			}));
			if (startNewTrace) return runWithTeardown(() => (0, _bugtrack_core.startNewTrace)(() => executeSpan()));
			return runWithTeardown(executeSpan);
		};
		return require_invocationScope.withInvocationIsolationScope(wrappedFunction, wrapperOptions.context);
	} }), noMark);
}
exports.wrapMethodWithBugTrack = wrapMethodWithBugTrack;

//# sourceMappingURL=wrapMethodWithBugTrack.js.map