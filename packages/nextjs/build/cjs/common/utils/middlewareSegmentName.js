let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
const require_nextSpanAttributes = require("../nextSpanAttributes.js");
const require_parameterization = require("./parameterization.js");
// src/common/utils/middlewareSegmentName.ts
/** Matches the name Next.js gives a proxy run, `middleware {METHOD}`, and captures the method. */
const MIDDLEWARE_SPAN_NAME_REGEX = /^middleware (GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)/;
const MIDDLEWARE_METHODS = [
	"GET",
	"POST",
	"PUT",
	"DELETE",
	"PATCH",
	"HEAD",
	"OPTIONS"
];
const DYNAMIC_SEGMENTS_ONLY_ROUTE_REGEX = /^(?:\/:[^/]+)+$/;
const FILE_EXTENSION_REGEX = /\.[^./]+$/;
/**
* Returns the segment of a proxy run: its name, `middleware {METHOD} {route}` when the request path matches a route of
* the route manifest and `middleware {METHOD}` otherwise, and the matched route.
*
* The proxy runs before Next.js routes the request, so no span of the proxy carries the route. Without it, a trace that
* starts at the proxy would be named after the proxy alone.
*
* Takes the attributes of the `Middleware.execute` span, or of the `Next.request` span that Next.js puts around it.
*/
function getMiddlewareSegment(attributes) {
	const method = getMiddlewareMethod(attributes);
	if (!method) return;
	const target = attributes?.[_bugtrack_conventions_attributes.HTTP_TARGET];
	return getMiddlewareSegmentForPath(method, typeof target === "string" ? withBasePath((0, _bugtrack_core.stripUrlQueryAndFragment)(target)) : void 0);
}
/**
* Returns the segment of a proxy run for `pathname`, including the `basePath`: its name, `middleware {METHOD} {route}`
* when the path matches a route of the route manifest and `middleware {METHOD}` otherwise, and the matched route.
*/
function getMiddlewareSegmentForPath(method, pathname) {
	const path = pathname ? (0, _bugtrack_core.stripUrlQueryAndFragment)(pathname) : void 0;
	const matchedRoute = path ? require_parameterization.maybeParameterizeRoute(path) : void 0;
	const route = matchedRoute ? require_parameterization.stripBasePath(matchedRoute) : void 0;
	if (!path || !route || isLikelyPublicFile(path, route)) return { name: `middleware ${method}` };
	const nextRoute = toNextRouteFormat(route);
	return {
		name: `middleware ${method} ${nextRoute}`,
		route: nextRoute
	};
}
/**
* Next.js serves `public/` files before dynamic routes, and the manifest does not list them, as there can be many. A
* route made only of dynamic segments matches nearly every path, so a path that ends in a file extension is more likely
* a file than a page of that route.
*/
function isLikelyPublicFile(path, route) {
	return DYNAMIC_SEGMENTS_ONLY_ROUTE_REGEX.test(route) && FILE_EXTENSION_REGEX.test(path);
}
function getMiddlewareMethod(attributes) {
	const spanName = attributes?.[require_nextSpanAttributes.ATTR_NEXT_SPAN_NAME];
	const methodFromName = typeof spanName === "string" ? spanName.match(MIDDLEWARE_SPAN_NAME_REGEX)?.[1] : void 0;
	if (methodFromName) return methodFromName;
	const method = attributes?.[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD] ?? attributes?.[_bugtrack_conventions_attributes.HTTP_METHOD];
	return typeof method === "string" && MIDDLEWARE_METHODS.includes(method) ? method : void 0;
}
function withBasePath(pathname) {
	const basePath = require_parameterization.getBasePath();
	if (!basePath) return pathname;
	return pathname === "/" ? basePath : `${basePath}${pathname}`;
}
function toNextRouteFormat(route) {
	return route.split("/").map((segment) => {
		if (!segment.startsWith(":")) return segment;
		if (segment.endsWith("*?")) return `[[...${segment.slice(1, -2)}]]`;
		if (segment.endsWith("*")) return `[...${segment.slice(1, -1)}]`;
		return `[${segment.slice(1)}]`;
	}).join("/");
}
exports.MIDDLEWARE_SPAN_NAME_REGEX = MIDDLEWARE_SPAN_NAME_REGEX;
exports.getMiddlewareSegment = getMiddlewareSegment;
exports.getMiddlewareSegmentForPath = getMiddlewareSegmentForPath;

//# sourceMappingURL=middlewareSegmentName.js.map