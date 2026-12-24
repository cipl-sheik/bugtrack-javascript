import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import { contextLinesIntegration, init as init$1, linkedErrorsIntegration } from "@bugtrack/node";
// src/server/sdk.ts
/**
* Only the integrations needed to enrich captured errors with source context and `cause` chains.
* Node's auto-instrumentation defaults are left out because `Tracer` records Effect's own spans.
*/
function getDefaultIntegrations() {
	return [contextLinesIntegration(), linkedErrorsIntegration()];
}
/**
* Initializes the BugTrack Effect SDK for Node.js servers.
*
* @param options - Configuration options for the SDK
* @returns The initialized BugTrack client, or undefined if initialization failed
*/
function init(options) {
	const opts = {
		..._INTERNAL_captureOptionsSetByUser(options),
		defaultIntegrations: options.defaultIntegrations ?? getDefaultIntegrations()
	};
	applySdkMetadata(opts, "effect", ["effect", "node"]);
	return init$1(opts);
}
export { getDefaultIntegrations, init };

//# sourceMappingURL=sdk.js.map