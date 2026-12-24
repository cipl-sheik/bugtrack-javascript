import { captureException, getActiveSpan, getCurrentScope, getRootSpan, handleCallbackErrors, parseStringToURLObject, setCapturedScopesOnSpan, winterCGRequestToRequestData, withIsolationScope } from "@bugtrack/core";
import { getMiddlewareSegmentForPath } from "./utils/middlewareSegmentName.js";
import { flushSafelyWithTimeout, waitUntil } from "./utils/responseEnd.js";
// src/common/wrapMiddlewareWithBugTrack.ts
/**
* Wraps Next.js middleware with BugTrack error instrumentation.
*
* The middleware transaction itself is created by Next.js' native OpenTelemetry instrumentation
* (the `Middleware.execute` span, normalized by `enhanceMiddlewareRootSpan`), so this wrapper no
* longer starts its own span. It only forks an isolation scope, captures errors, and flushes.
*
* @param middleware The middleware handler.
* @returns a wrapped middleware handler.
*/
function wrapMiddlewareWithBugTrack(middleware) {
	return new Proxy(middleware, { apply: async (wrappingTarget, thisArg, args) => {
		return withIsolationScope((isolationScope) => {
			const req = args[0];
			const currentScope = getCurrentScope();
			if (req instanceof Request) {
				isolationScope.setSDKProcessingMetadata({ normalizedRequest: winterCGRequestToRequestData(req) });
				currentScope.setTransactionName(getMiddlewareSegmentForPath(req.method, parseStringToURLObject(req.url)?.pathname).name);
			} else currentScope.setTransactionName("middleware");
			const activeSpan = getActiveSpan();
			if (activeSpan) {
				const rootSpan = getRootSpan(activeSpan);
				if (rootSpan) setCapturedScopesOnSpan(rootSpan, currentScope, isolationScope);
			}
			return handleCallbackErrors(() => wrappingTarget.apply(thisArg, args), (error) => {
				captureException(error, { mechanism: {
					type: "auto.function.nextjs.wrap_middleware",
					handled: false
				} });
			}, () => {
				waitUntil(flushSafelyWithTimeout());
			});
		});
	} });
}
export { wrapMiddlewareWithBugTrack };

//# sourceMappingURL=wrapMiddlewareWithBugTrack.js.map