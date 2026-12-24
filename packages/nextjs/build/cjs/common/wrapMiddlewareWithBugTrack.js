let _bugtrack_core = require("@bugtrack/core");
const require_middlewareSegmentName = require("./utils/middlewareSegmentName.js");
const require_responseEnd = require("./utils/responseEnd.js");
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
		return (0, _bugtrack_core.withIsolationScope)((isolationScope) => {
			const req = args[0];
			const currentScope = (0, _bugtrack_core.getCurrentScope)();
			if (req instanceof Request) {
				isolationScope.setSDKProcessingMetadata({ normalizedRequest: (0, _bugtrack_core.winterCGRequestToRequestData)(req) });
				currentScope.setTransactionName(require_middlewareSegmentName.getMiddlewareSegmentForPath(req.method, (0, _bugtrack_core.parseStringToURLObject)(req.url)?.pathname).name);
			} else currentScope.setTransactionName("middleware");
			const activeSpan = (0, _bugtrack_core.getActiveSpan)();
			if (activeSpan) {
				const rootSpan = (0, _bugtrack_core.getRootSpan)(activeSpan);
				if (rootSpan) (0, _bugtrack_core.setCapturedScopesOnSpan)(rootSpan, currentScope, isolationScope);
			}
			return (0, _bugtrack_core.handleCallbackErrors)(() => wrappingTarget.apply(thisArg, args), (error) => {
				(0, _bugtrack_core.captureException)(error, { mechanism: {
					type: "auto.function.nextjs.wrap_middleware",
					handled: false
				} });
			}, () => {
				require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
			});
		});
	} });
}
exports.wrapMiddlewareWithBugTrack = wrapMiddlewareWithBugTrack;

//# sourceMappingURL=wrapMiddlewareWithBugTrack.js.map