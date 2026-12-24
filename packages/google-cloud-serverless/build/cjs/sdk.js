let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_gcp_context = require("./integrations/gcp-context.js");
const require_google_cloud_grpc = require("./integrations/google-cloud-grpc.js");
const require_google_cloud_http = require("./integrations/google-cloud-http.js");
// src/sdk.ts
function getCjsOnlyIntegrations() {
	return [require_google_cloud_http.googleCloudHttpIntegration({ optional: true }), require_google_cloud_grpc.googleCloudGrpcIntegration({ optional: true })];
}
/** Get the default integrations for the GCP SDK. */
function getDefaultIntegrations(_options) {
	return [
		...(0, _bugtrack_node.getDefaultIntegrationsWithoutPerformance)(),
		require_gcp_context.gcpContextIntegration(),
		...getCjsOnlyIntegrations()
	];
}
/**
* @see {@link BugTrack.init}
*/
function init(options = {}) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options)
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "google-cloud-serverless", ["google-cloud-serverless", "node"]);
	return (0, _bugtrack_node.init)(opts);
}
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.init = init;

//# sourceMappingURL=sdk.js.map