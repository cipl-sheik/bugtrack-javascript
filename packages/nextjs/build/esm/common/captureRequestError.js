import { captureException, filterCollectedUrl, headersToDict, withScope } from "@bugtrack/core";
import { isPrerenderControlFlowError } from "./nextNavigationErrorUtils.js";
import { flushSafelyWithTimeout, waitUntil } from "./utils/responseEnd.js";
// src/common/captureRequestError.ts
/**
* Reports errors passed to the the Next.js `onRequestError` instrumentation hook.
*/
function captureRequestError(error, request, errorContext) {
	if (isPrerenderControlFlowError(error)) return;
	withScope((scope) => {
		scope.setSDKProcessingMetadata({ normalizedRequest: {
			headers: headersToDict(request.headers),
			method: request.method
		} });
		scope.setContext("nextjs", {
			request_path: filterCollectedUrl(request.path, scope.getClient()),
			router_kind: errorContext.routerKind,
			router_path: errorContext.routePath,
			route_type: errorContext.routeType
		});
		scope.setTransactionName(`${request.method} ${errorContext.routePath}`);
		captureException(error, { mechanism: {
			handled: false,
			type: "auto.function.nextjs.on_request_error"
		} });
		waitUntil(flushSafelyWithTimeout());
	});
}
export { captureRequestError };

//# sourceMappingURL=captureRequestError.js.map