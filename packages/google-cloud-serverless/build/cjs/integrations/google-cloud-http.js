let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
// src/integrations/google-cloud-http.ts
const INTEGRATION_NAME = "GoogleCloudHttp";
const SETUP_CLIENTS = /* @__PURE__ */ new WeakMap();
const _googleCloudHttpIntegration = ((options = {}) => {
	const optional = options.optional || false;
	return {
		name: INTEGRATION_NAME,
		setupOnce() {
			try {
				const commonModule = require("@google-cloud/common");
				(0, _bugtrack_core.fill)(commonModule.Service.prototype, "request", wrapRequestFunction);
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
const googleCloudHttpIntegration = (0, _bugtrack_core.defineIntegration)(_googleCloudHttpIntegration);
/** Returns a wrapped function that makes a request with tracing enabled */
function wrapRequestFunction(orig) {
	return function(reqOpts, callback) {
		const httpMethod = reqOpts.method || "GET";
		const client = (0, _bugtrack_core.getClient)();
		const serverAddress = getServerAddress(this.apiEndpoint);
		const streamedName = serverAddress ? `${httpMethod} ${serverAddress}` : httpMethod;
		const span = SETUP_CLIENTS.has(client) ? (0, _bugtrack_node.startInactiveSpan)({
			name: !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? streamedName : `${httpMethod} ${(0, _bugtrack_core.stripUrlQueryAndFragment)(reqOpts.uri)}`,
			onlyIfParent: true,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_CLIENT,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.serverless",
				[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: httpMethod,
				[_bugtrack_conventions_attributes.SERVER_ADDRESS]: serverAddress,
				[_bugtrack_conventions_attributes.URL_DOMAIN]: serverAddress,
				[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(reqOpts.uri)
			}
		}) : new _bugtrack_core.BugTrackNonRecordingSpan();
		orig.call(this, reqOpts, (...args) => {
			span.end();
			callback(...args);
		});
	};
}
/** Extracts the host of the API endpoint the request is sent to */
function getServerAddress(apiEndpoint) {
	const url = (0, _bugtrack_core.parseStringToURLObject)(apiEndpoint);
	return url && !(0, _bugtrack_core.isURLObjectRelative)(url) ? url.host : apiEndpoint;
}
exports.googleCloudHttpIntegration = googleCloudHttpIntegration;

//# sourceMappingURL=google-cloud-http.js.map