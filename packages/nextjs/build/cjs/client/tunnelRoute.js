const require_tunnelPathnameMatch = require("../common/utils/tunnelPathnameMatch.js");
// src/client/tunnelRoute.ts
/**
* Sends events through the managed tunnel when `withBugTrackConfig` has a `tunnelRoute`, unless `BugTrack.init` sets its
* own `tunnel`. A fixed path goes in as `path`, so the browser sends the envelope content type the Vercel rewrite
* matches, and gets the framework's trailing slash default like any other managed tunnel.
*/
function applyTunnelRouteOption(options) {
	const tunnelRoute = require_tunnelPathnameMatch.getInjectedTunnelRoute();
	if (!tunnelRoute || options.tunnel) return;
	if (tunnelRoute === true) {
		options.tunnel = true;
		return;
	}
	options.tunnel = { path: tunnelRoute };
}
exports.applyTunnelRouteOption = applyTunnelRouteOption;

//# sourceMappingURL=tunnelRoute.js.map