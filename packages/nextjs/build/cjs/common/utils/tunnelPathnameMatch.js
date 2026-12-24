let _bugtrack_core = require("@bugtrack/core");
// src/common/utils/tunnelPathnameMatch.ts
const globalWithInjectedValues = _bugtrack_core.GLOBAL_OBJ;
/**
* The path of the tunnel route handler (`app/bugtrack-tunnel/route.ts`).
* Users create the file at this path, so the value is a public contract.
*/
const TUNNEL_ROUTE_HANDLER_PATH = "/bugtrack-tunnel";
/**
* The `tunnelRoute` of `withBugTrackConfig`, which `withBugTrackConfig` injects: the fixed tunnel path with the `basePath`,
* or `true` for the path derived from the DSN. The client bundle reads it from `env`. On the server, `@bugtrack/nextjs` is
* external, so `env` isn't inlined there and it reads the injected global instead.
*/
function getInjectedTunnelRoute() {
	const tunnelRoute = process.env._bugtrackTunnelRoute || globalWithInjectedValues._bugtrackTunnelRoute;
	if (!tunnelRoute) return;
	return tunnelRoute === "true" ? true : tunnelRoute;
}
/**
* The managed tunnel the `tunnelRoute` enables on the server, like `serveTunnelIntegration` with these options. A fixed
* path already has the `basePath`.
*/
function getTunnelRouteServerOptions() {
	const tunnelRoute = getInjectedTunnelRoute();
	if (!tunnelRoute) return;
	return tunnelRoute === true ? {} : { path: tunnelRoute };
}
/**
* Returns true when `pathname` is exactly the BugTrack tunnel route or a sub-path
* (`tunnelPath` + `/...`). A plain `startsWith(tunnelPath)` is unsafe: e.g. tunnel
* `/api/t` must not match `/api/things`.
*/
function isPathnameUnderBugTrackTunnelRoute(pathname, tunnelPath) {
	return pathname === tunnelPath || pathname.startsWith(`${tunnelPath}/`);
}
/**
* Returns a pattern for the request targets (path and query) of the tunnel paths: a path, with an optional trailing
* slash and any query. It must never match more than the tunnel paths, see GHSA-mchm-gjx6-7h55.
*/
function getTunnelRouteRequestPattern(tunnelPaths) {
	return new RegExp(`^(?:${tunnelPaths.map(_bugtrack_core.escapeStringForRegex).join("|")})/?(?:\\?|$)`);
}
exports.TUNNEL_ROUTE_HANDLER_PATH = TUNNEL_ROUTE_HANDLER_PATH;
exports.getInjectedTunnelRoute = getInjectedTunnelRoute;
exports.getTunnelRouteRequestPattern = getTunnelRouteRequestPattern;
exports.getTunnelRouteServerOptions = getTunnelRouteServerOptions;
exports.isPathnameUnderBugTrackTunnelRoute = isPathnameUnderBugTrackTunnelRoute;

//# sourceMappingURL=tunnelPathnameMatch.js.map