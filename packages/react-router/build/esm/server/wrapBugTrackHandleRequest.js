import { BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_ROUTE } from "@bugtrack/conventions/attributes";
import { getActiveSpan, getCurrentScope, getRootSpan, updateSpanName } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
import { registerServerBuildGlobal } from "./serverBuild.js";
import { isInstrumentationApiUsed } from "./serverGlobals.js";
// src/server/wrapBugTrackHandleRequest.ts
/**
* Wraps the original handleRequest function to add BugTrack instrumentation.
*
* @param originalHandle - The original handleRequest function to wrap
* @returns A wrapped version of the handle request function with BugTrack instrumentation
*/
function wrapBugTrackHandleRequest(originalHandle) {
	registerServerBuildGlobal();
	return async function bugtrackInstrumentedHandleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext) {
		const matches = routerContext?.staticHandlerContext?.matches;
		const parameterizedPath = matches?.length ? [...matches].reverse().find((match) => match.route.path)?.route.path ?? "/" : void 0;
		const activeSpan = getActiveSpan();
		const rootSpan = activeSpan ? getRootSpan(activeSpan) : void 0;
		if (parameterizedPath && rootSpan) {
			const routeName = parameterizedPath.startsWith("/") ? parameterizedPath : `/${parameterizedPath}`;
			const transactionName = `${request.method} ${routeName}`;
			updateSpanName(rootSpan, transactionName);
			getCurrentScope().setTransactionName(transactionName);
			if (isInstrumentationApiUsed()) rootSpan.setAttributes({
				[HTTP_ROUTE]: routeName,
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "route"
			});
			else rootSpan.setAttributes({
				[HTTP_ROUTE]: routeName,
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[BUGTRACK_ORIGIN]: "auto.http.react_router.request_handler"
			});
		}
		try {
			if (isRouterContextProvider(loadContext)) return await originalHandle(request, responseStatusCode, responseHeaders, routerContext, loadContext);
			else return await originalHandle(request, responseStatusCode, responseHeaders, routerContext, loadContext);
		} finally {
			await flushIfServerless();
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
export { wrapBugTrackHandleRequest };

//# sourceMappingURL=wrapBugTrackHandleRequest.js.map