import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import { getDefaultIntegrationsWithoutPerformance, init as init$1 } from "@bugtrack/node";
import { gcpContextIntegration } from "./integrations/gcp-context.js";
// src/sdk.ts
function getCjsOnlyIntegrations() {
	return [];
}
/** Get the default integrations for the GCP SDK. */
function getDefaultIntegrations(_options) {
	return [
		...getDefaultIntegrationsWithoutPerformance(),
		gcpContextIntegration(),
		...getCjsOnlyIntegrations()
	];
}
/**
* @see {@link BugTrack.init}
*/
function init(options = {}) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		..._INTERNAL_captureOptionsSetByUser(options)
	};
	applySdkMetadata(opts, "google-cloud-serverless", ["google-cloud-serverless", "node"]);
	return init$1(opts);
}
export { getDefaultIntegrations, init };

//# sourceMappingURL=sdk.js.map