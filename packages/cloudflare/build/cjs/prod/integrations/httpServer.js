let _bugtrack_core = require("@bugtrack/core");
// src/integrations/httpServer.ts
const INTEGRATION_NAME = "HttpServer";
/**
* The incoming request options of the client's `httpServerIntegration`. If the integration does not
* set `maxRequestBodySize`, `dataCollection.httpBodies` decides. Without the integration, the SDK
* attaches no request body.
*/
function getHttpServerRequestOptions(client) {
	return client.getIntegrationByName(INTEGRATION_NAME)?.requestOptions ?? { maxRequestBodySize: "none" };
}
const _httpServerIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		requestOptions: {
			maxRequestBodySize: options.maxRequestBodySize,
			ignoreRequestBody: options.ignoreRequestBody,
			ignoreIncomingRequests: options.ignoreIncomingRequests,
			ignoreStaticAssets: options.ignoreStaticAssets ?? true,
			spans: options.spans,
			onSpanCreated: options.onSpanCreated,
			onSpanEnd: options.onSpanEnd
		}
	};
});
/**
* Attaches the bodies of incoming requests to your Worker to events, and lets you choose which requests get spans.
*
* @example
* ```ts
* BugTrack.init({
*   integrations: [
*     BugTrack.httpServerIntegration({
*       maxRequestBodySize: 'medium',
*       ignoreRequestBody: (url) => url.includes('/health'),
*     }),
*   ],
* });
* ```
*/
const httpServerIntegration = (0, _bugtrack_core.defineIntegration)(_httpServerIntegration);
exports.getHttpServerRequestOptions = getHttpServerRequestOptions;
exports.httpServerIntegration = httpServerIntegration;

//# sourceMappingURL=httpServer.js.map