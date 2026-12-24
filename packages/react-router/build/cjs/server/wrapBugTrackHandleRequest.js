let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_serverBuild = require("./serverBuild.js");
const require_serverGlobals = require("./serverGlobals.js");
// src/server/wrapBugTrackHandleRequest.ts
/**
* Wraps the original handleRequest function to add BugTrack instrumentation.
*
* @param originalHandle - The original handleRequest function to wrap
* @returns A wrapped version of the handle request function with BugTrack instrumentation
*/
function wrapBugTrackHandleRequest(originalHandle) {
	require_serverBuild.registerServerBuildGlobal();
	return async function bugtrackInstrumentedHandleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext) {
		const matches = routerContext?.staticHandlerContext?.matches;
		const parameterizedPath = matches?.length ? [...matches].reverse().find((match) => match.route.path)?.route.path ?? "/" : void 0;
		const activeSpan = (0, _bugtrack_core.getActiveSpan)();
		const rootSpan = activeSpan ? (0, _bugtrack_core.getRootSpan)(activeSpan) : void 0;
		if (parameterizedPath && rootSpan) {
			const routeName = parameterizedPath.startsWith("/") ? parameterizedPath : `/${parameterizedPath}`;
			const transactionName = `${request.method} ${routeName}`;
			(0, _bugtrack_core.updateSpanName)(rootSpan, transactionName);
			(0, _bugtrack_core.getCurrentScope)().setTransactionName(transactionName);
			if (require_serverGlobals.isInstrumentationApiUsed()) rootSpan.setAttributes({
				[_bugtrack_conventions_attributes.HTTP_ROUTE]: routeName,
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route"
			});
			else rootSpan.setAttributes({
				[_bugtrack_conventions_attributes.HTTP_ROUTE]: routeName,
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.react_router.request_handler"
			});
		}
		try {
			if (isRouterContextProvider(loadContext)) return await originalHandle(request, responseStatusCode, responseHeaders, routerContext, loadContext);
			else return await originalHandle(request, responseStatusCode, responseHeaders, routerContext, loadContext);
		} finally {
			await (0, _bugtrack_core_server.flushIfServerless)();
		}
		/**
		* Helper type guard to determine if the context is a RouterContextProvider.
		*
		* @param ctx - The context to check
		* @returns True if the context is a RouterContextProvider
		*/
		function isRouterContextProvider(ctx) {
			return typeof ctx?.get === "function";
		}
	};
}
exports.wrapBugTrackHandleRequest = wrapBugTrackHandleRequest;

//# sourceMappingURL=wrapBugTrackHandleRequest.js.map