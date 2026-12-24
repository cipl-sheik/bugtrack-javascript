let _bugtrack_core = require("@bugtrack/core");
const require_responseEnd = require("../common/utils/responseEnd.js");
// src/edge/wrapApiHandlerWithBugTrack.ts
/**
* Wraps a Next.js edge route handler with BugTrack error monitoring.
*/
function wrapApiHandlerWithBugTrack(handler, parameterizedRoute) {
	return new Proxy(handler, { apply: async (wrappingTarget, thisArg, args) => {
		return (0, _bugtrack_core.withIsolationScope)(async (isolationScope) => {
			const req = args[0];
			if (req instanceof Request) {
				const method = req.method || "GET";
				isolationScope.setTransactionName(`${method} ${parameterizedRoute}`);
				isolationScope.setSDKProcessingMetadata({ normalizedRequest: (0, _bugtrack_core.winterCGRequestToRequestData)(req) });
			} else isolationScope.setTransactionName(`handler (${parameterizedRoute})`);
			const activeSpan = (0, _bugtrack_core.getActiveSpan)();
			const rootSpan = activeSpan ? (0, _bugtrack_core.getRootSpan)(activeSpan) : void 0;
			if (rootSpan) (0, _bugtrack_core.setCapturedScopesOnSpan)(rootSpan, (0, _bugtrack_core.getCurrentScope)(), isolationScope);
			try {
				return await wrappingTarget.apply(thisArg, args);
			} catch (error) {
				(0, _bugtrack_core.captureException)(error, { mechanism: {
					type: "auto.function.nextjs.wrap_api_handler",
					handled: false
				} });
				await require_responseEnd.flushSafelyWithTimeout();
				throw error;
			}
		});
	} });
}
exports.wrapApiHandlerWithBugTrack = wrapApiHandlerWithBugTrack;

//# sourceMappingURL=wrapApiHandlerWithBugTrack.js.map