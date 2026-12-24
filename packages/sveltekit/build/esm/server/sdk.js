import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import { getDefaultIntegrations, init as init$1 } from "@bugtrack/node";
import { vercelCronsIntegration } from "@bugtrack/server-utils";
import { rewriteFramesIntegration as rewriteFramesIntegration$1 } from "../server-common/integrations/rewriteFramesIntegration.js";
import { svelteKitSpansIntegration } from "../server-common/integrations/svelteKitSpans.js";
import { httpIntegration as httpIntegration$1 } from "./integrations/http.js";
// src/server/sdk.ts
/**
* Initialize the Server-side BugTrack SDK
* @param options
*/
function init(options) {
	const opts = {
		defaultIntegrations: [
			...getDefaultIntegrations(options).filter((integration) => integration.name !== "Http"),
			rewriteFramesIntegration$1(),
			httpIntegration$1(),
			svelteKitSpansIntegration(),
			vercelCronsIntegration()
		],
		enableOpenTelemetrySetup: true,
		..._INTERNAL_captureOptionsSetByUser(options)
	};
	applySdkMetadata(opts, "sveltekit", ["sveltekit", "node"]);
	return init$1(opts);
}
export { init };

//# sourceMappingURL=sdk.js.map