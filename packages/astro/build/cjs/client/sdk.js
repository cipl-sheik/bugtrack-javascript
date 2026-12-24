let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
const require_tunnel = require("../tunnel.js");
const require_browserTracingIntegration = require("./browserTracingIntegration.js");
const require_routeProvider = require("./routeProvider.js");
// src/client/sdk.ts
/**
* Initialize the client side of the BugTrack Astro SDK.
*
* @param options Configuration options for the SDK.
*/
function init(options) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		routeProvider: require_routeProvider.createAstroRouteProvider(),
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options)
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "astro", ["astro", "browser"]);
	require_tunnel.applyAstroTunnelOptions(opts);
	return (0, _bugtrack_browser.init)(opts);
}
function getDefaultIntegrations(options) {
	if (typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__) return [...(0, _bugtrack_browser.getDefaultIntegrations)(options), require_browserTracingIntegration.browserTracingIntegration()];
	else return (0, _bugtrack_browser.getDefaultIntegrations)(options);
}
exports.init = init;

//# sourceMappingURL=sdk.js.map