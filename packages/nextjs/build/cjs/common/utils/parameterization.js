let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
// src/common/utils/parameterization.ts
const globalWithInjectedManifest = _bugtrack_core.GLOBAL_OBJ;
let cachedManifest = null;
let cachedManifestString = void 0;
const compiledRegexCache = /* @__PURE__ */ new Map();
const routeResultCache = /* @__PURE__ */ new Map();
const MAX_ROUTE_RESULT_CACHE_SIZE = 1e3;
const globalWithInjectedBasePath = _bugtrack_core.GLOBAL_OBJ;
/**
* Strips trailing slash from a pathname, unless it's the root path.
* This normalizes paths like '/about/' to '/about' to handle Next.js `trailingSlash: true` config.
*/
function stripTrailingSlash(pathname) {
	return pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}
/**
* Returns the configured `basePath`, if any.
*/
function getBasePath() {
	return process.env._bugtrackBasePath ?? globalWithInjectedBasePath._bugtrackBasePath;
}
/**
* Removes the configured `basePath` from a pathname.
*
* App Router routes are generated with `basePath` baked in, but Next strips it internally for the
* Pages Router, so `__BUILD_MANIFEST.sortedPages` holds routes without it.
*/
function stripBasePath(pathname) {
	const basePath = getBasePath();
	return basePath && (pathname === basePath || pathname.startsWith(`${basePath}/`)) ? pathname.slice(basePath.length) || "/" : pathname;
}
const SEGMENT_STATIC = 0;
const SEGMENT_DYNAMIC = 1;
const SEGMENT_END = 2;
const SEGMENT_CATCH_ALL = 3;
const SEGMENT_OPTIONAL_CATCH_ALL = 4;
/**
* Calculate the specificity rank for a single route segment.
* Lower ranks indicate more specific segments.
*/
function getSegmentSpecificity(segment) {
	if (segment === void 0) return SEGMENT_END;
	if (!segment.startsWith(":")) return SEGMENT_STATIC;
	const paramName = segment.substring(1);
	if (paramName.endsWith("*?")) return SEGMENT_OPTIONAL_CATCH_ALL;
	if (paramName.endsWith("*")) return SEGMENT_CATCH_ALL;
	return SEGMENT_DYNAMIC;
}
/**
* Compare two route paths by specificity, ordering the most specific route first.
*
* Routes are compared segment by segment, with the first segment they disagree on deciding the
* winner. Comparing aggregate scores instead would rank a short catch-all like '/:locale/:rest*'
* above a longer but strictly narrower route like '/:locale/guides/:category/:rest*', because the
* longer route accumulates more score simply by having more segments.
*
* Routes of differing lengths are compared one segment past the shorter one, where `SEGMENT_END`
* decides whether continuing narrows the route or widens it: '/:locale/foo' is more specific than
* '/:locale', but '/:locale' is more specific than '/:locale/:rest*'.
*/
function compareRouteSpecificity(routePathA, routePathB) {
	const segmentsA = routePathA.split("/").filter(Boolean);
	const segmentsB = routePathB.split("/").filter(Boolean);
	const comparedSegmentCount = Math.min(segmentsA.length, segmentsB.length) + 1;
	for (let i = 0; i < comparedSegmentCount; i++) {
		const difference = getSegmentSpecificity(segmentsA[i]) - getSegmentSpecificity(segmentsB[i]);
		if (difference !== 0) return difference;
	}
	return 0;
}
/**
* Get compiled regex from cache or create and cache it.
*/
function getCompiledRegex(regexString) {
	if (compiledRegexCache.has(regexString)) return compiledRegexCache.get(regexString) ?? null;
	try {
		const regex = new RegExp(regexString);
		compiledRegexCache.set(regexString, regex);
		return regex;
	} catch (error) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Could not compile regex", {
			regexString,
			error
		});
		return null;
	}
}
/**
* Get and cache the route manifest from the global object.
* @returns The parsed route manifest or null if not available/invalid.
*/
function getManifest() {
	if (!globalWithInjectedManifest?._bugtrackRouteManifest || typeof globalWithInjectedManifest._bugtrackRouteManifest !== "string") return null;
	const currentManifestString = globalWithInjectedManifest._bugtrackRouteManifest;
	if (cachedManifest && cachedManifestString === currentManifestString) return cachedManifest;
	compiledRegexCache.clear();
	routeResultCache.clear();
	let manifest = {
		staticRoutes: [],
		dynamicRoutes: []
	};
	try {
		manifest = JSON.parse(currentManifestString);
		if (!Array.isArray(manifest.staticRoutes) || !Array.isArray(manifest.dynamicRoutes)) return null;
		cachedManifest = manifest;
		cachedManifestString = currentManifestString;
		return manifest;
	} catch {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Could not extract route manifest");
		return null;
	}
}
/**
* Find matching routes from static and dynamic route collections.
* @param route - The route to match against.
* @param staticRoutes - Array of static route objects.
* @param dynamicRoutes - Array of dynamic route objects.
* @returns Array of matching route paths.
*/
function findMatchingRoutes(route, staticRoutes, dynamicRoutes) {
	const matches = [];
	if (staticRoutes.some((r) => r.path === route)) return [route];
	for (const dynamicRoute of dynamicRoutes) if (dynamicRoute.regex) {
		if (getCompiledRegex(dynamicRoute.regex)?.test(route)) matches.push(dynamicRoute.path);
	}
	if (!route.startsWith("/:")) {
		for (const dynamicRoute of dynamicRoutes) if (dynamicRoute.hasOptionalPrefix && dynamicRoute.regex) {
			const routeWithPrefix = route === "/" ? "/BUGTRACK_OPTIONAL_PREFIX" : `/BUGTRACK_OPTIONAL_PREFIX${route}`;
			if (getCompiledRegex(dynamicRoute.regex)?.test(routeWithPrefix)) matches.push(dynamicRoute.path);
		}
	}
	return matches;
}
/**
* Parameterize a route using the route manifest.
*
* @param route - The route to parameterize.
* @returns The parameterized route or undefined if no parameterization is needed.
*/
const maybeParameterizeRoute = (route) => {
	const manifest = getManifest();
	if (!manifest) return;
	const normalizedRoute = route.length > 1 && route.endsWith("/") ? route.slice(0, -1) : route;
	if (routeResultCache.has(normalizedRoute)) return routeResultCache.get(normalizedRoute);
	const { staticRoutes, dynamicRoutes } = manifest;
	if (!Array.isArray(staticRoutes) || !Array.isArray(dynamicRoutes)) return;
	const result = findMatchingRoutes(normalizedRoute, staticRoutes, dynamicRoutes).sort(compareRouteSpecificity)[0];
	if (routeResultCache.size >= MAX_ROUTE_RESULT_CACHE_SIZE) routeResultCache.delete(routeResultCache.keys().next().value);
	routeResultCache.set(normalizedRoute, result);
	return result;
};
exports.getBasePath = getBasePath;
exports.getManifest = getManifest;
exports.maybeParameterizeRoute = maybeParameterizeRoute;
exports.stripBasePath = stripBasePath;
exports.stripTrailingSlash = stripTrailingSlash;

//# sourceMappingURL=parameterization.js.map