import { applyBrowserTunnelDefaults, consoleSandbox } from "@bugtrack/core";
// src/client/tunnelRoute.ts
let hasWarnedAboutManagedTunnelRouteOverride = false;
/**
* Applies the managed tunnel route from `bugtrackTanstackStart({ tunnelRoute: ... })` unless the user already
* configured an explicit runtime `tunnel` option in `BugTrack.init()`, then serves the tunnel under the base path
* Start routes on. A `basePath` the user set wins.
*/
function applyTunnelRouteOption(options) {
	applyManagedTunnelRoute(options);
	const basePath = typeof __BUGTRACK_TANSTACKSTART_TUNNEL_BASE_PATH__ !== "undefined" ? __BUGTRACK_TANSTACKSTART_TUNNEL_BASE_PATH__ : "";
	options.tunnel = applyBrowserTunnelDefaults(options.tunnel, { basePath });
}
function applyManagedTunnelRoute(options) {
	const managedTunnelRoute = typeof __BUGTRACK_TANSTACKSTART_TUNNEL_ROUTE__ !== "undefined" ? __BUGTRACK_TANSTACKSTART_TUNNEL_ROUTE__ : void 0;
	if (!managedTunnelRoute) return;
	if (options.tunnel) {
		if (options.tunnel !== managedTunnelRoute && !hasWarnedAboutManagedTunnelRouteOverride) {
			hasWarnedAboutManagedTunnelRouteOverride = true;
			consoleSandbox(() => {
				console.warn("[@bugtrack/tanstackstart-react] `BugTrack.init({ tunnel: ... })` overrides the managed `bugtrackTanstackStart({ tunnelRoute: ... })` route. Remove the runtime `tunnel` option if you want the managed tunnel route to be used.");
			});
		}
		return;
	}
	options.tunnel = managedTunnelRoute;
}
export { applyTunnelRouteOption };

//# sourceMappingURL=tunnelRoute.js.map