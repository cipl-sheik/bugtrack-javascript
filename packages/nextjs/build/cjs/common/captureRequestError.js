let _bugtrack_core = require("@bugtrack/core");
const require_nextNavigationErrorUtils = require("./nextNavigationErrorUtils.js");
const require_responseEnd = require("./utils/responseEnd.js");
// src/common/captureRequestError.ts
/**
* Reports errors passed to the the Next.js `onRequestError` instrumentation hook.
*/
function captureRequestError(error, request, errorContext) {
	if (require_nextNavigationErrorUtils.isPrerenderControlFlowError(error)) return;
	(0, _bugtrack_core.withScope)((scope) => {
		scope.setSDKProcessingMetadata({ normalizedRequest: {
			headers: (0, _bugtrack_core.headersToDict)(request.headers),
			method: request.method
		} });
		scope.setContext("nextjs", {
			request_path: (0, _bugtrack_core.filterCollectedUrl)(request.path, scope.getClient()),
			router_kind: errorContext.routerKind,
			router_path: errorContext.routePath,
			route_type: errorContext.routeType
		});
		scope.setTransactionName(`${request.method} ${errorContext.routePath}`);
		(0, _bugtrack_core.captureException)(error, { mechanism: {
			handled: false,
			type: "auto.function.nextjs.on_request_error"
		} });
		require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
	});
}
exports.captureRequestError = captureRequestError;

//# sourceMappingURL=captureRequestError.js.map