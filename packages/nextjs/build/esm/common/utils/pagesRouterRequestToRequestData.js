import { httpRequestToRequestData, parseStringToURLObject } from "@bugtrack/core";
// src/common/utils/pagesRouterRequestToRequestData.ts
const NEXT_REQUEST_META = Symbol.for("NextInternalRequestMeta");
/**
* Converts a Pages Router request into request data for events.
*
* Next.js strips `basePath` from `req.url` before running pages and API routes, but keeps the URL as it was originally
* requested in its internal request meta (`initURL`). We use that one so the reported URL matches what was requested.
*/
function pagesRouterRequestToRequestData(req) {
	const requestData = httpRequestToRequestData(req);
	const initUrl = req[NEXT_REQUEST_META]?.initURL;
	const initUrlObject = typeof initUrl === "string" ? parseStringToURLObject(initUrl) : void 0;
	const originalUrl = initUrlObject ? `${initUrlObject.pathname}${initUrlObject.search}${initUrlObject.hash}` : void 0;
	if (!originalUrl || originalUrl === req.url) return requestData;
	const { url, query_string } = httpRequestToRequestData({
		url: originalUrl,
		headers: req.headers,
		socket: req.socket
	});
	return {
		...requestData,
		url,
		query_string
	};
}
export { pagesRouterRequestToRequestData };

//# sourceMappingURL=pagesRouterRequestToRequestData.js.map