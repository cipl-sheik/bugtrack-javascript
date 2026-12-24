import { HTTP_ROUTE, HTTP_TARGET, URL_PATH } from "@bugtrack/conventions/attributes";
import { getClient } from "@bugtrack/core";
import { getSanitizedRequestUrl } from "./urls.js";
// src/common/utils/setUrlProcessingMetadata.ts
/**
* Sets the URL processing metadata for the event.
*/
function setUrlProcessingMetadata(event) {
	if (event.type !== "transaction" || event.contexts?.trace?.op !== "http.server" || !event.contexts?.trace?.data) return;
	if (!getClient()) return;
	const traceData = event.contexts.trace.data;
	const componentRoute = traceData["next.route"] || traceData[HTTP_ROUTE];
	const httpTarget = traceData[URL_PATH] ?? traceData[HTTP_TARGET];
	if (!componentRoute) return;
	const isolationScopeData = event.sdkProcessingMetadata?.capturedSpanIsolationScope?.getScopeData();
	const headersDict = isolationScopeData?.sdkProcessingMetadata?.normalizedRequest?.headers;
	const url = getSanitizedRequestUrl(componentRoute, void 0, headersDict, httpTarget?.toString());
	if (url && isolationScopeData?.sdkProcessingMetadata) {
		isolationScopeData.sdkProcessingMetadata.normalizedRequest = isolationScopeData.sdkProcessingMetadata.normalizedRequest || {};
		isolationScopeData.sdkProcessingMetadata.normalizedRequest.url = url;
	}
}
export { setUrlProcessingMetadata };

//# sourceMappingURL=setUrlProcessingMetadata.js.map