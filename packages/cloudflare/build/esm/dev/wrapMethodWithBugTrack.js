import { BUGTRACK_OP, BUGTRACK_ORIGIN, CODE_FUNCTION_NAME } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { captureException, continueTrace, isObjectLike, isThenable, startNewTrace, startSpan } from "@bugtrack/core";
import { flushAndDispose, getOriginalWaitUntil } from "./flush.js";
import { ensureInstrumented } from "./instrument.js";
import { init } from "./sdk.js";
import { continueCloudflareTrace } from "./utils/cloudflareTrace.js";
import { getInvocationState, getInvocationWaitUntil } from "./utils/invocationContext.js";
import { withInvocationIsolationScope } from "./utils/invocationScope.js";
import { extractRpcMeta } from "./utils/rpcMeta.js";
import { buildSpanLinks, getStoredSpanContext, storeSpanContext } from "./utils/traceLinks.js";
// src/wrapMethodWithBugTrack.ts
/**
* Resolves uninstrumented DO storage for the current invocation.
* Prefer `thisArg.ctx` (the live Durable Object instance) over the context captured at
* construction time to avoid cross-DO I/O errors in the same isolate.
*/
function resolveOriginalStorage(context, thisArg) {
	if (isObjectLike(thisArg) && "ctx" in thisArg) {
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
	return ensureInstrumented(handler, (original) => new Proxy(original, { apply(target, thisArg, rawArgs) {
		const { startNewTrace: startNewTrace$1, origin } = wrapperOptions;
		let args = rawArgs;
		let rpcMeta;
		if (wrapperOptions.spanOp === "rpc") {
			const extracted = extractRpcMeta(rawArgs);
			args = extracted.args;
			rpcMeta = extracted.rpcMeta;
		}
		const spanName = typeof wrapperOptions.spanName === "function" ? wrapperOptions.spanName(rpcMeta) : wrapperOptions.spanName;
		const wrappedFunction = (scope) => {
			const context = wrapperOptions.context;
			const invocationState = getInvocationState();
			const waitUntil = invocationState ? getInvocationWaitUntil(invocationState) : context ? getOriginalWaitUntil(context)?.bind(context) : void 0;
			const storage = resolveOriginalStorage(context, thisArg);
			let scopeClient = scope.getClient();
			if (startNewTrace$1 || !scopeClient?.getTransport()) {
				const client = init({
					...wrapperOptions.options,
					ctx: context
				});
				scope.setClient(client);
				scopeClient = client;
			}
			const clientToDispose = scopeClient;
			const methodName = spanName || "unknown";
			const teardown = async () => {
				if (startNewTrace$1 && storage) storeSpanContext(storage, methodName);
				await flushAndDispose(clientToDispose);
			};
			const onFulfilled = (res) => {
				waitUntil?.(teardown());
				return res;
			};
			const captureAndRethrow = (e) => {
				captureException(e, { mechanism: {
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
			continueCloudflareTrace(context);
			if (!spanName) try {
				if (callback) callback(...args);
				const result = Reflect.apply(target, thisArg, args);
				if (isThenable(result)) return result.then(onFulfilled, onRejected);
				else return onFulfilled(result);
			} catch (e) {
				return onRejected(e);
			}
			const attributes = wrapperOptions.spanOp ? {
				[BUGTRACK_OP]: wrapperOptions.spanOp,
				[BUGTRACK_ORIGIN]: origin,
				...wrapperOptions.spanOp === FUNCTION && { [CODE_FUNCTION_NAME]: methodName }
			} : {};
			const executeSpan = () => {
				return startSpan({
					name: methodName,
					attributes
				}, (span) => {
					if (startNewTrace$1 && storage) {
						const storedContext = getStoredSpanContext(storage, methodName);
						if (storedContext) {
							span.addLinks(buildSpanLinks(storedContext));
							const sampledFlag = storedContext.sampled ? "1" : "0";
							span.setAttribute("bugtrack.previous_trace", `${storedContext.traceId}-${storedContext.spanId}-${sampledFlag}`);
						}
					}
					try {
						const result = Reflect.apply(target, thisArg, args);
						if (isThenable(result)) return result.then(void 0, captureAndRethrow);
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
				if (isThenable(out)) return out.then((res) => {
					waitUntil?.(teardown());
					return res;
				}, (e) => {
					waitUntil?.(teardown());
					throw e;
				});
				waitUntil?.(teardown());
				return out;
			};
			if (rpcMeta) return runWithTeardown(() => continueTrace({
				bugtrackTrace: rpcMeta["bugtrack-trace"] || "",
				baggage: rpcMeta.baggage || ""
			}, () => {
				continueCloudflareTrace(context);
				return executeSpan();
			}));
			if (startNewTrace$1) return runWithTeardown(() => startNewTrace(() => executeSpan()));
			return runWithTeardown(executeSpan);
		};
		return withInvocationIsolationScope(wrappedFunction, wrapperOptions.context);
	} }), noMark);
}
export { wrapMethodWithBugTrack };

//# sourceMappingURL=wrapMethodWithBugTrack.js.map