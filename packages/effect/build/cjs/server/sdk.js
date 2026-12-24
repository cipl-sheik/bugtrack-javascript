let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
// src/server/sdk.ts
/**
* Only the integrations needed to enrich captured errors with source context and `cause` chains.
* Node's auto-instrumentation defaults are left out because `Tracer` records Effect's own spans.
*/
function getDefaultIntegrations() {
	return [(0, _bugtrack_node.contextLinesIntegration)(), (0, _bugtrack_node.linkedErrorsIntegration)()];
}
/**
* Initializes the BugTrack Effect SDK for Node.js servers.
*
* @param options - Configuration options for the SDK
* @returns The initialized BugTrack client, or undefined if initialization failed
*/
function init(options) {
	const opts = {
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options),
		defaultIntegrations: options.defaultIntegrations ?? getDefaultIntegrations()
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "effect", ["effect", "node"]);
	return (0, _bugtrack_node.init)(opts);
}
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.init = init;

//# sourceMappingURL=sdk.js.map