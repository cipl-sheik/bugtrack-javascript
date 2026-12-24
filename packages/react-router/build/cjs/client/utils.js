let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
// src/client/utils.ts
const WINDOW = _bugtrack_core.GLOBAL_OBJ;
const GLOBAL_OBJ_WITH_DATA_ROUTER = _bugtrack_core.GLOBAL_OBJ;
/**
* Resolves a navigate argument to a pathname string.
*
* React Router's navigate() accepts a string, number, or a To object ({ pathname, search, hash }).
* All fields in the To object are optional (Partial<Path>), so we need to detect object args
* to avoid "[object Object]" transaction names.
*/
function resolveNavigateArg(target) {
	if (!(0, _bugtrack_core.isObjectLike)(target)) return String(target);
	const pathname = target.pathname;
	if (typeof pathname === "string") return pathname || "/";
	return WINDOW.location?.pathname || "/";
}
/**
* Resolves a navigate argument to the full destination path, preserving `search`/`hash` from a
* To object. Unlike `resolveNavigateArg` (used for span/route naming, which should stay a bare
* path), this is used to derive `url.full`/`url.path`, which should reflect the actual
* destination the user is navigating to, including any query string.
*/
function resolveNavigateUrl(target) {
	if (!(0, _bugtrack_core.isObjectLike)(target)) return String(target);
	const { pathname, search, hash } = target;
	return `${typeof pathname === "string" && pathname !== "" ? pathname : WINDOW.location?.pathname || "/"}${typeof search === "string" ? search : ""}${typeof hash === "string" ? hash : ""}`;
}
function getNavigateBaseUrl(currentUrl) {
	const origin = WINDOW.location?.origin || "http://localhost";
	let pathname = WINDOW.location?.pathname;
	if (!pathname && currentUrl) try {
		pathname = new URL(currentUrl, origin).pathname;
	} catch {
		pathname = currentUrl.startsWith("/") ? currentUrl : `/${currentUrl}`;
	}
	pathname = pathname || "/";
	return `${origin}${pathname.endsWith("/") ? pathname : `${pathname}/`}`;
}
/**
* Resolves a navigate argument to an absolute URL for `url.full`/`url.path`, correctly handling
* relative targets (no leading slash) by resolving them against the current URL instead of the
* document origin alone.
*/
function resolveNavigateAbsoluteUrl(target, currentUrl) {
	const destination = resolveNavigateUrl(target);
	try {
		const resolved = new URL(destination, getNavigateBaseUrl(currentUrl));
		return (0, _bugtrack_browser.getAbsoluteUrl)(`${resolved.pathname}${resolved.search}${resolved.hash}`);
	} catch {
		return (0, _bugtrack_browser.getAbsoluteUrl)(destination);
	}
}
/**
* Updates a navigation span's name and `url.path`/`url.full` from the current `location`.
*/
function updateNavigationSpanUrlFromLocation(span) {
	if (!WINDOW.location) return;
	const { pathname, search = "", hash = "" } = WINDOW.location;
	const destinationUrl = (0, _bugtrack_browser.getAbsoluteUrl)(`${pathname}${search}${hash}`);
	const client = (0, _bugtrack_core.getClient)();
	span.updateName(client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : pathname);
	span.setAttributes({
		[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
		[_bugtrack_conventions_attributes.URL_PATH]: pathname,
		[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(destinationUrl)
	});
}
function normalizePathname(pathname) {
	let normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
	if (normalized.length > 1 && normalized.endsWith("/")) normalized = normalized.slice(0, -1);
	return normalized;
}
/**
* The route template for the current match, or `undefined` when nothing matched.
*
* Built from the whole matched chain rather than the leaf alone: nested routes carry paths
* relative to their parent, and index and layout routes carry none at all, so the leaf on its own
* is either a fragment of the route (`edit`) or missing entirely.
*/
function getRouteTemplate(routerState) {
	const { matches } = routerState;
	if (!matches.length) return;
	let template = "";
	for (const match of matches) {
		const routePath = match.route.path;
		if (!routePath) continue;
		template = routePath.startsWith("/") ? routePath : `${template.replace(/\/$/, "")}/${routePath}`;
	}
	return normalizePathname(template);
}
/**
* Names a root span after the route the router matched.
*
* With span streaming there is nothing low cardinality to fall back to when nothing matched, so
* the span keeps the name it started with rather than taking on the raw URL.
*/
function updateSpanWithParameterizedRoute(span, routerState) {
	const routeTemplate = getRouteTemplate(routerState);
	const client = (0, _bugtrack_core.getClient)();
	if (!routeTemplate && client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client)) return;
	const parameterizedRoute = routeTemplate || normalizePathname(routerState.location.pathname);
	span.updateName(parameterizedRoute);
	span.setAttributes({
		[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
		[_bugtrack_conventions_attributes.URL_TEMPLATE]: parameterizedRoute
	});
}
/**
* Updates a navigation span's URL attributes and parameterizes its name from the router state.
* Used after numeric navigations (`navigate(-1)` / `navigate(1)`) where route hooks may not
* supply a pattern (e.g. index routes).
*
* `url.path` reflects raw `location.pathname` (may include a trailing slash when the server
* redirects index routes), while `url.template` is normalized without trailing slashes.
*/
function finalizeNavigationSpanFromRouterState(span, routerState) {
	updateNavigationSpanUrlFromLocation(span);
	if (!WINDOW.location) return;
	const { pathname } = WINDOW.location;
	if (routerState.navigation?.state === "idle" && normalizePathname(routerState.location.pathname) === normalizePathname(pathname)) updateSpanWithParameterizedRoute(span, routerState);
}
/**
* Finalizes a navigation span after numeric navigation using the hydrated data router when
* available, otherwise falls back to URL attributes from `location` alone.
*/
function finalizeNavigationSpanFromHydratedRouter(span) {
	const router = GLOBAL_OBJ_WITH_DATA_ROUTER.__reactRouterDataRouter;
	if (router) finalizeNavigationSpanFromRouterState(span, router.state);
	else updateNavigationSpanUrlFromLocation(span);
}
exports.finalizeNavigationSpanFromHydratedRouter = finalizeNavigationSpanFromHydratedRouter;
exports.finalizeNavigationSpanFromRouterState = finalizeNavigationSpanFromRouterState;
exports.normalizePathname = normalizePathname;
exports.resolveNavigateAbsoluteUrl = resolveNavigateAbsoluteUrl;
exports.resolveNavigateArg = resolveNavigateArg;
exports.resolveNavigateUrl = resolveNavigateUrl;
exports.updateNavigationSpanUrlFromLocation = updateNavigationSpanUrlFromLocation;
exports.updateSpanWithParameterizedRoute = updateSpanWithParameterizedRoute;

//# sourceMappingURL=utils.js.map