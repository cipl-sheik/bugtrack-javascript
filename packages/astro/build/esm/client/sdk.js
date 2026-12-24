import { getDefaultIntegrations as getDefaultIntegrations$1, init as init$1 } from "@bugtrack/browser";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import { applyAstroTunnelOptions } from "../tunnel.js";
import { browserTracingIntegration as browserTracingIntegration$1 } from "./browserTracingIntegration.js";
import { createAstroRouteProvider } from "./routeProvider.js";
// src/client/sdk.ts
/**
* Initialize the client side of the BugTrack Astro SDK.
*
* @param options Configuration options for the SDK.
*/
function init(options) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		routeProvider: createAstroRouteProvider(),
		..._INTERNAL_captureOptionsSetByUser(options)
	};
	applySdkMetadata(opts, "astro", ["astro", "browser"]);
	applyAstroTunnelOptions(opts);
	return init$1(opts);
}
function getDefaultIntegrations(options) {
	if (typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__) return [...getDefaultIntegrations$1(options), browserTracingIntegration$1()];
	else return getDefaultIntegrations$1(options);
}
export { init };

//# sourceMappingURL=sdk.js.map