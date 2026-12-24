import { __require } from "../_virtual/_rolldown/runtime.js";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, HTTP_REQUEST_METHOD, SERVER_ADDRESS, URL_DOMAIN, URL_FULL } from "@bugtrack/conventions/attributes";
import { HTTP_CLIENT } from "@bugtrack/conventions/op";
import { BugTrackNonRecordingSpan, defineIntegration, fill, filterCollectedUrl, getClient, hasSpanStreamingEnabled, isURLObjectRelative, parseStringToURLObject, stripUrlQueryAndFragment } from "@bugtrack/core";
import { startInactiveSpan } from "@bugtrack/node";
// src/integrations/google-cloud-http.ts
const INTEGRATION_NAME = "GoogleCloudHttp";
const SETUP_CLIENTS = /* @__PURE__ */ new WeakMap();
const _googleCloudHttpIntegration = ((options = {}) => {
	const optional = options.optional || false;
	return {
		name: INTEGRATION_NAME,
		setupOnce() {
			try {
				const commonModule = __require("@google-cloud/common");
				fill(commonModule.Service.prototype, "request", wrapRequestFunction);
			} catch (e) {
				if (!optional) throw e;
			}
		},
		setup(client) {
			SETUP_CLIENTS.set(client, true);
		}
	};
});
/**
* Adds tracing for requests to Google Cloud services made with REST-based Google Cloud client libraries.
*/
const googleCloudHttpIntegration = defineIntegration(_googleCloudHttpIntegration);
/** Returns a wrapped function that makes a request with tracing enabled */
function wrapRequestFunction(orig) {
	return function(reqOpts, callback) {
		const httpMethod = reqOpts.method || "GET";
		const client = getClient();
		const serverAddress = getServerAddress(this.apiEndpoint);
		const streamedName = serverAddress ? `${httpMethod} ${serverAddress}` : httpMethod;
		const span = SETUP_CLIENTS.has(client) ? startInactiveSpan({
			name: !!client && hasSpanStreamingEnabled(client) ? streamedName : `${httpMethod} ${stripUrlQueryAndFragment(reqOpts.uri)}`,
			onlyIfParent: true,
			attributes: {
				[BUGTRACK_OP]: HTTP_CLIENT,
				[BUGTRACK_ORIGIN]: "auto.http.serverless",
				[HTTP_REQUEST_METHOD]: httpMethod,
				[SERVER_ADDRESS]: serverAddress,
				[URL_DOMAIN]: serverAddress,
				[URL_FULL]: filterCollectedUrl(reqOpts.uri)
			}
		}) : new BugTrackNonRecordingSpan();
		orig.call(this, reqOpts, (...args) => {
			span.end();
			callback(...args);
		});
	};
}
/** Extracts the host of the API endpoint the request is sent to */
function getServerAddress(apiEndpoint) {
	const url = parseStringToURLObject(apiEndpoint);
	return url && !isURLObjectRelative(url) ? url.host : apiEndpoint;
}
export { googleCloudHttpIntegration };

//# sourceMappingURL=google-cloud-http.js.map