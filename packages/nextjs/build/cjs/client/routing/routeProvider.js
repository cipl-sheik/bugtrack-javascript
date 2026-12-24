let _bugtrack_react = require("@bugtrack/react");
const require_parameterization = require("../../common/utils/parameterization.js");
const require_pagesRouterRoutingInstrumentation = require("./pagesRouterRoutingInstrumentation.js");
// src/client/routing/routeProvider.ts
/**
* Resolves a URL against whichever router manifest the app ships.
*
* App Router routes are generated with `basePath` baked in, which is what `location.pathname` gives
* us; Next strips it internally for the Pages Router, so the fallback strips it too.
*/
function resolveNextRoute(url) {
	const pathname = require_parameterization.stripTrailingSlash(url.pathname);
	return require_parameterization.maybeParameterizeRoute(pathname) ?? require_pagesRouterRoutingInstrumentation.getNextRouteFromPathname(require_parameterization.stripBasePath(pathname));
}
/**
* A route provider backed by the route manifests Next.js injects at build time.
*
* Both manifests are on the global object before `BugTrack.init` runs, so this needs no router and no
* tracing integration: registering it is what lets anything else in the SDK name a route.
*/
function createNextRouteProvider() {
	return (0, _bugtrack_react.createUrlRouteProvider)(resolveNextRoute);
}
exports.createNextRouteProvider = createNextRouteProvider;

//# sourceMappingURL=routeProvider.js.map