let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_utils = require("../common/utils.js");
const require_utils$1 = require("./utils.js");
// src/server-common/load.ts
/**
* @inheritdoc
*/
function wrapLoadWithBugTrack(origLoad) {
	return new Proxy(origLoad, { apply: async (wrappingTarget, thisArg, args) => {
		const event = args[0];
		if (event.__bugtrack_wrapped__) return wrappingTarget.apply(thisArg, args);
		(0, _bugtrack_core.addNonEnumerableProperty)(event, "__bugtrack_wrapped__", true);
		const routeId = require_utils.getRouteId(event) ?? void 0;
		const pathname = require_utils.getPathname(event);
		const routeOrPathname = routeId ? routeId : pathname;
		const client = (0, _bugtrack_core.getClient)();
		const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		try {
			return await (0, _bugtrack_core.startSpan)({
				name: hasSpanStreaming ? "load" : routeOrPathname,
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
					[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "load",
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.sveltekit",
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: routeId ? "route" : "url",
					[_bugtrack_conventions_attributes.URL_PATH]: pathname,
					[_bugtrack_conventions_attributes.HTTP_ROUTE]: routeId,
					...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: routeOrPathname }
				}
			}, () => wrappingTarget.apply(thisArg, args));
		} catch (e) {
			require_utils$1.sendErrorToBugTrack(e, "load");
			throw e;
		} finally {
			await (0, _bugtrack_core_server.flushIfServerless)();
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
		(0, _bugtrack_core.addNonEnumerableProperty)(event, "__bugtrack_wrapped__", true);
		const routeId = require_utils.getRouteId(event) ?? void 0;
		const pathname = require_utils.getPathname(event);
		const routeOrPathname = routeId ? routeId : pathname;
		const client = (0, _bugtrack_core.getClient)();
		const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		try {
			return await (0, _bugtrack_core.startSpan)({
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
					[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "load",
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.sveltekit.server",
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: routeId ? "route" : "url",
					[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: event.request.method,
					[_bugtrack_conventions_attributes.URL_PATH]: pathname,
					[_bugtrack_conventions_attributes.HTTP_ROUTE]: routeId,
					...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: routeOrPathname }
				},
				name: hasSpanStreaming ? "load" : routeOrPathname
			}, () => wrappingTarget.apply(thisArg, args));
		} catch (e) {
			require_utils$1.sendErrorToBugTrack(e, "load");
			throw e;
		} finally {
			await (0, _bugtrack_core_server.flushIfServerless)();
		}
	} });
}
exports.wrapLoadWithBugTrack = wrapLoadWithBugTrack;
exports.wrapServerLoadWithBugTrack = wrapServerLoadWithBugTrack;

//# sourceMappingURL=load.js.map