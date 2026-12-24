let _bugtrack_core = require("@bugtrack/core");
// src/server/serverBuild.ts
/** @internal */
const GLOBAL_KEY = "__bugtrackSetServerBuild";
let _serverBuild;
/** @internal */
function setServerBuild(build) {
	_serverBuild = build;
}
/** @internal */
function getMiddlewareName(routeId, index) {
	if (!_serverBuild?.routes) return void 0;
	const route = _serverBuild.routes[routeId];
	if (!route?.module?.middleware) return void 0;
	return route.module.middleware[index]?.name || void 0;
}
function withoutTrailingSlash(path) {
	return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}
/**
* Whether the current request renders a path from the build's `prerender` list.
*
* In production these paths are served as static files and never reach the request handler, so a
* render of one is the build-time prerender. Trace meta tags must not be written into that HTML:
* every visitor of the static page would continue the same trace.
*
* @internal
*/
function isPrerenderRequest() {
	const prerender = _serverBuild?.prerender;
	if (!prerender?.length) return false;
	const url = (0, _bugtrack_core.getIsolationScope)().getScopeData().sdkProcessingMetadata.normalizedRequest?.url;
	const pathname = url ? (0, _bugtrack_core.parseStringToURLObject)(url)?.pathname : void 0;
	if (!pathname) return false;
	const requestPath = withoutTrailingSlash(pathname);
	return prerender.some((path) => withoutTrailingSlash(path) === requestPath);
}
/** @internal */
function registerServerBuildGlobal() {
	_bugtrack_core.GLOBAL_OBJ[GLOBAL_KEY] = setServerBuild;
}
exports.GLOBAL_KEY = GLOBAL_KEY;
exports.getMiddlewareName = getMiddlewareName;
exports.isPrerenderRequest = isPrerenderRequest;
exports.registerServerBuildGlobal = registerServerBuildGlobal;
exports.setServerBuild = setServerBuild;

//# sourceMappingURL=serverBuild.js.map