let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_utils = require("./utils.js");
// src/server-common/serverRoute.ts
/**
* Wraps a server route handler for API or server routes registered in `+server.(js|js)` files.
*
* This function will automatically capture any errors that occur during the execution of the route handler
* and it will start a span for the duration of your route handler.
*
* @example
* ```js
* import { wrapServerRouteWithBugTrack } from '@bugtrack/sveltekit';
*
* const get = async event => {
*   return new Response(JSON.stringify({ message: 'hello world' }));
* }
*
* export const GET = wrapServerRouteWithBugTrack(get);
* ```
*
* @param originalRouteHandler your server route handler
* @param httpMethod the HTTP method of your route handler
*
* @returns a wrapped version of your server route handler
*/
function wrapServerRouteWithBugTrack(originalRouteHandler) {
	return new Proxy(originalRouteHandler, { apply: async (wrappingTarget, thisArg, args) => {
		const event = args[0];
		if (event.__bugtrack_wrapped__) return wrappingTarget.apply(thisArg, args);
		const routeId = event.route?.id ?? void 0;
		const httpMethod = event.request.method;
		const methodAndRoute = `${httpMethod} ${routeId || "Server Route"}`;
		(0, _bugtrack_core.addNonEnumerableProperty)(event, "__bugtrack_wrapped__", true);
		const client = (0, _bugtrack_core.getClient)();
		const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		try {
			return await (0, _bugtrack_core.startSpan)({
				name: hasSpanStreaming ? httpMethod || _bugtrack_core.FUNCTION_SPAN_NAME_FALLBACK : methodAndRoute,
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
					[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: httpMethod,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.sveltekit",
					[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: httpMethod,
					[_bugtrack_conventions_attributes.HTTP_ROUTE]: routeId,
					...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: methodAndRoute }
				},
				onlyIfParent: true
			}, () => wrappingTarget.apply(thisArg, args));
		} catch (e) {
			require_utils.sendErrorToBugTrack(e, "server_route");
			throw e;
		} finally {
			await (0, _bugtrack_core_server.flushIfServerless)();
		}
	} });
}
exports.wrapServerRouteWithBugTrack = wrapServerRouteWithBugTrack;

//# sourceMappingURL=serverRoute.js.map