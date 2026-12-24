let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
const require_urls = require("./urls.js");
// src/common/utils/setUrlProcessingMetadata.ts
/**
* Sets the URL processing metadata for the event.
*/
function setUrlProcessingMetadata(event) {
	if (event.type !== "transaction" || event.contexts?.trace?.op !== "http.server" || !event.contexts?.trace?.data) return;
	if (!(0, _bugtrack_core.getClient)()) return;
	const traceData = event.contexts.trace.data;
	const componentRoute = traceData["next.route"] || traceData[_bugtrack_conventions_attributes.HTTP_ROUTE];
	const httpTarget = traceData[_bugtrack_conventions_attributes.URL_PATH] ?? traceData[_bugtrack_conventions_attributes.HTTP_TARGET];
	if (!componentRoute) return;
	const isolationScopeData = event.sdkProcessingMetadata?.capturedSpanIsolationScope?.getScopeData();
	const headersDict = isolationScopeData?.sdkProcessingMetadata?.normalizedRequest?.headers;
	const url = require_urls.getSanitizedRequestUrl(componentRoute, void 0, headersDict, httpTarget?.toString());
	if (url && isolationScopeData?.sdkProcessingMetadata) {
		isolationScopeData.sdkProcessingMetadata.normalizedRequest = isolationScopeData.sdkProcessingMetadata.normalizedRequest || {};
		isolationScopeData.sdkProcessingMetadata.normalizedRequest.url = url;
	}
}
exports.setUrlProcessingMetadata = setUrlProcessingMetadata;

//# sourceMappingURL=setUrlProcessingMetadata.js.map