import { _INTERNAL_filterKeyValueData, defineIntegration, filterCollectedUrl, safeSetSpanJSONAttributes } from "@bugtrack/core";
import { WINDOW, getHttpRequestData } from "../helpers.js";
import { BUGTRACK_IS_LOCALHOST, BUGTRACK_OP, HTTP_REQUEST_HEADER_KEY_BASE, URL_FULL, USER_AGENT_ORIGINAL } from "@bugtrack/conventions/attributes";
// src/integrations/httpcontext.ts
/**
* Adds the page URL, user agent and referrer to events.
*/
const httpContextIntegration = defineIntegration(() => {
	return {
		name: "HttpContext",
		preprocessEvent(event, _hint, client) {
			if (!WINDOW.navigator && !WINDOW.location && !WINDOW.document) return;
			const { url, headers: collectedHeaders } = getHttpRequestData(client);
			const behavior = client.getDataCollectionOptions().httpHeaders.request;
			const userHeaders = Object.entries(event.request?.headers ?? {}).filter(([key]) => !(key in collectedHeaders));
			const headers = {
				..._INTERNAL_filterKeyValueData(collectedHeaders, behavior),
				...Object.fromEntries(userHeaders)
			};
			event.request = {
				url: filterCollectedUrl(url, client),
				...event.request,
				...Object.keys(headers).length > 0 ? { headers } : { headers: void 0 }
			};
		},
		processSpan(span, client) {
			if (!WINDOW.navigator && !WINDOW.location && !WINDOW.document) return;
			const reqData = getHttpRequestData(client);
			const headers = _INTERNAL_filterKeyValueData(reqData.headers, client.getDataCollectionOptions().httpHeaders.request);
			const referer = headers["Referer"];
			const { hostname, protocol } = WINDOW.location || {};
			safeSetSpanJSONAttributes(span, {
				[USER_AGENT_ORIGINAL]: headers["User-Agent"],
				[BUGTRACK_IS_LOCALHOST]: protocol === "file:" || hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || !!hostname?.endsWith(".localhost"),
				...span.is_segment && {
					[URL_FULL]: span.attributes?.[BUGTRACK_OP] !== "http.client" ? filterCollectedUrl(reqData.url) : void 0,
					[`${HTTP_REQUEST_HEADER_KEY_BASE}.referer`]: referer ? [referer] : void 0
				}
			});
		}
	};
});
export { httpContextIntegration };

//# sourceMappingURL=httpcontext.js.map