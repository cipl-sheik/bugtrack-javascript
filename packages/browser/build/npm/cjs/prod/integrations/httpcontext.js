let _bugtrack_core = require("@bugtrack/core");
const require_helpers = require("../helpers.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
// src/integrations/httpcontext.ts
/**
* Adds the page URL, user agent and referrer to events.
*/
const httpContextIntegration = (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: "HttpContext",
		preprocessEvent(event, _hint, client) {
			if (!require_helpers.WINDOW.navigator && !require_helpers.WINDOW.location && !require_helpers.WINDOW.document) return;
			const { url, headers: collectedHeaders } = require_helpers.getHttpRequestData(client);
			const behavior = client.getDataCollectionOptions().httpHeaders.request;
			const userHeaders = Object.entries(event.request?.headers ?? {}).filter(([key]) => !(key in collectedHeaders));
			const headers = {
				...(0, _bugtrack_core._INTERNAL_filterKeyValueData)(collectedHeaders, behavior),
				...Object.fromEntries(userHeaders)
			};
			event.request = {
				url: (0, _bugtrack_core.filterCollectedUrl)(url, client),
				...event.request,
				...Object.keys(headers).length > 0 ? { headers } : { headers: void 0 }
			};
		},
		processSpan(span, client) {
			if (!require_helpers.WINDOW.navigator && !require_helpers.WINDOW.location && !require_helpers.WINDOW.document) return;
			const reqData = require_helpers.getHttpRequestData(client);
			const headers = (0, _bugtrack_core._INTERNAL_filterKeyValueData)(reqData.headers, client.getDataCollectionOptions().httpHeaders.request);
			const referer = headers["Referer"];
			const { hostname, protocol } = require_helpers.WINDOW.location || {};
			(0, _bugtrack_core.safeSetSpanJSONAttributes)(span, {
				[_bugtrack_conventions_attributes.USER_AGENT_ORIGINAL]: headers["User-Agent"],
				[_bugtrack_conventions_attributes.BUGTRACK_IS_LOCALHOST]: protocol === "file:" || hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || !!hostname?.endsWith(".localhost"),
				...span.is_segment && {
					[_bugtrack_conventions_attributes.URL_FULL]: span.attributes?.[_bugtrack_conventions_attributes.BUGTRACK_OP] !== "http.client" ? (0, _bugtrack_core.filterCollectedUrl)(reqData.url) : void 0,
					[`${_bugtrack_conventions_attributes.HTTP_REQUEST_HEADER_KEY_BASE}.referer`]: referer ? [referer] : void 0
				}
			});
		}
	};
});
exports.httpContextIntegration = httpContextIntegration;

//# sourceMappingURL=httpcontext.js.map