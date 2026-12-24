let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
const require_helpers = require("../helpers.js");
// src/integrations/fetchStreamPerformance.ts
const responseToStreamSpan = /* @__PURE__ */ new WeakMap();
const responseToFallbackTimeout = /* @__PURE__ */ new WeakMap();
const STREAM_RESOLVE_FALLBACK_MS = 9e4;
const STREAMING_CONTENT_TYPES = [
	"text/event-stream",
	"application/x-ndjson",
	"application/stream+json"
];
/**
* Measures how long streamed `fetch` responses take until the whole body has loaded, not only until the headers
* arrive.
*/
const fetchStreamPerformanceIntegration = (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: "FetchStreamPerformance",
		setup(client) {
			(0, _bugtrack_core.addFetchEndInstrumentationHandler)((handlerData) => {
				if (handlerData.response) {
					const streamSpan = responseToStreamSpan.get(handlerData.response);
					if (streamSpan && handlerData.endTimestamp) {
						streamSpan.end(handlerData.endTimestamp);
						const fallbackTimeout = responseToFallbackTimeout.get(handlerData.response);
						if (fallbackTimeout) clearTimeout(fallbackTimeout);
					}
				}
			});
			(0, _bugtrack_core.addFetchInstrumentationHandler)((handlerData) => {
				if (handlerData.endTimestamp && handlerData.response) {
					const contentType = handlerData.response.headers?.get("content-type") || "";
					if (handlerData.response.headers?.get("content-length") || !STREAMING_CONTENT_TYPES.some((t) => contentType.startsWith(t))) return;
					const url = handlerData.fetchData?.url || "";
					const method = handlerData.fetchData?.method || "GET";
					const parsedUrl = (0, _bugtrack_core.parseStringToURLObject)(url);
					const sanitizedUrl = url.startsWith("data:") ? (0, _bugtrack_core.stripDataUrlContent)(url) : parsedUrl ? (0, _bugtrack_core.getSanitizedUrlStringFromUrlObject)(parsedUrl) : url;
					const domain = (0, _bugtrack_core.getUrlDomain)(url, require_helpers.WINDOW.location?.href);
					const streamedName = domain ? `${method} ${domain}` : method;
					const streamSpan = (0, _bugtrack_core_browser.startInactiveSpan)({
						name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? streamedName : `${method} ${sanitizedUrl}`,
						startTime: handlerData.endTimestamp,
						attributes: {
							[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)((0, _bugtrack_core.stripDataUrlContent)(url)),
							[_bugtrack_conventions_attributes.URL_DOMAIN]: domain,
							[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: method,
							type: "fetch",
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_CLIENT_STREAM,
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.browser.stream"
						}
					});
					responseToStreamSpan.set(handlerData.response, streamSpan);
					const fallbackTimeout = setTimeout(() => {
						if (streamSpan.isRecording()) streamSpan.end();
					}, STREAM_RESOLVE_FALLBACK_MS);
					responseToFallbackTimeout.set(handlerData.response, fallbackTimeout);
				}
			});
		}
	};
});
exports.fetchStreamPerformanceIntegration = fetchStreamPerformanceIntegration;

//# sourceMappingURL=fetchStreamPerformance.js.map