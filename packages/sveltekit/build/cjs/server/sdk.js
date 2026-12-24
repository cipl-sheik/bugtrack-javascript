let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_rewriteFramesIntegration = require("../server-common/integrations/rewriteFramesIntegration.js");
const require_svelteKitSpans = require("../server-common/integrations/svelteKitSpans.js");
const require_http = require("./integrations/http.js");
// src/server/sdk.ts
/**
* Initialize the Server-side BugTrack SDK
* @param options
*/
function init(options) {
	const opts = {
		defaultIntegrations: [
			...(0, _bugtrack_node.getDefaultIntegrations)(options).filter((integration) => integration.name !== "Http"),
			require_rewriteFramesIntegration.rewriteFramesIntegration(),
			require_http.httpIntegration(),
			require_svelteKitSpans.svelteKitSpansIntegration(),
			(0, _bugtrack_server_utils.vercelCronsIntegration)()
		],
		enableOpenTelemetrySetup: true,
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options)
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "sveltekit", ["sveltekit", "node"]);
	return (0, _bugtrack_node.init)(opts);
}
exports.init = init;

//# sourceMappingURL=sdk.js.map