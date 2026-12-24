import { createUrlRouteProvider } from "@bugtrack/react";
import { maybeParameterizeRoute, stripBasePath, stripTrailingSlash } from "../../common/utils/parameterization.js";
import { getNextRouteFromPathname } from "./pagesRouterRoutingInstrumentation.js";
// src/client/routing/routeProvider.ts
/**
* Resolves a URL against whichever router manifest the app ships.
*
* App Router routes are generated with `basePath` baked in, which is what `location.pathname` gives
* us; Next strips it internally for the Pages Router, so the fallback strips it too.
*/
function resolveNextRoute(url) {
	const pathname = stripTrailingSlash(url.pathname);
	return maybeParameterizeRoute(pathname) ?? getNextRouteFromPathname(stripBasePath(pathname));
}
/**
* A route provider backed by the route manifests Next.js injects at build time.
*
* Both manifests are on the global object before `BugTrack.init` runs, so this needs no router and no
* tracing integration: registering it is what lets anything else in the SDK name a route.
*/
function createNextRouteProvider() {
	return createUrlRouteProvider(resolveNextRoute);
}
export { createNextRouteProvider };

//# sourceMappingURL=routeProvider.js.map