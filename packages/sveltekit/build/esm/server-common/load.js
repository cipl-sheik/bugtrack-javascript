import { addNonEnumerableProperty, getClient, hasSpanStreamingEnabled, startSpan } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, HTTP_REQUEST_METHOD, HTTP_ROUTE, URL_PATH } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { getPathname, getRouteId } from "../common/utils.js";
import { sendErrorToBugTrack } from "./utils.js";
// src/server-common/load.ts
/**
* @inheritdoc
*/
function wrapLoadWithBugTrack(origLoad) {
	return new Proxy(origLoad, { apply: async (wrappingTarget, thisArg, args) => {
		const event = args[0];
		if (event.__bugtrack_wrapped__) return wrappingTarget.apply(thisArg, args);
		addNonEnumerableProperty(event, "__bugtrack_wrapped__", true);
		const routeId = getRouteId(event) ?? void 0;
		const pathname = getPathname(event);
		const routeOrPathname = routeId ? routeId : pathname;
		const client = getClient();
		const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
		try {
			return await startSpan({
				name: hasSpanStreaming ? "load" : routeOrPathname,
				attributes: {
					[BUGTRACK_OP]: FUNCTION,
					[CODE_FUNCTION_NAME]: "load",
					[BUGTRACK_ORIGIN]: "auto.function.sveltekit",
					[BUGTRACK_SEGMENT_NAME_SOURCE]: routeId ? "route" : "url",
					[URL_PATH]: pathname,
					[HTTP_ROUTE]: routeId,
					...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: routeOrPathname }
				}
			}, () => wrappingTarget.apply(thisArg, args));
		} catch (e) {
			sendErrorToBugTrack(e, "load");
			throw e;
		} finally {
			await flushIfServerless();
		}
	} });
}
/**
* Wrap a server-only load function (e.g. +page.server.js or +layout.server.js) with BugTrack functionality
*
* Usage:
*
* ```js
* // +page.serverjs
*
* import { wrapServerLoadWithBugTrack }
*
* export const load = wrapServerLoadWithBugTrack((event) => {
*   // your load code
* });
* ```
*
* @param origServerLoad SvelteKit user defined server-only load function
*/
function wrapServerLoadWithBugTrack(origServerLoad) {
	return new Proxy(origServerLoad, { apply: async (wrappingTarget, thisArg, args) => {
		const event = args[0];
		if (event.__bugtrack_wrapped__) return wrappingTarget.apply(thisArg, args);
		addNonEnumerableProperty(event, "__bugtrack_wrapped__", true);
		const routeId = getRouteId(event) ?? void 0;
		const pathname = getPathname(event);
		const routeOrPathname = routeId ? routeId : pathname;
		const client = getClient();
		const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
		try {
			return await startSpan({
				attributes: {
					[BUGTRACK_OP]: FUNCTION,
					[CODE_FUNCTION_NAME]: "load",
					[BUGTRACK_ORIGIN]: "auto.function.sveltekit.server",
					[BUGTRACK_SEGMENT_NAME_SOURCE]: routeId ? "route" : "url",
					[HTTP_REQUEST_METHOD]: event.request.method,
					[URL_PATH]: pathname,
					[HTTP_ROUTE]: routeId,
					...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: routeOrPathname }
				},
				name: hasSpanStreaming ? "load" : routeOrPathname
			}, () => wrappingTarget.apply(thisArg, args));
		} catch (e) {
			sendErrorToBugTrack(e, "load");
			throw e;
		} finally {
			await flushIfServerless();
		}
	} });
}
export { wrapLoadWithBugTrack, wrapServerLoadWithBugTrack };

//# sourceMappingURL=load.js.map