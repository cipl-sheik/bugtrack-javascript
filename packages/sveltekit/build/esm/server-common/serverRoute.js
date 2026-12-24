import { FUNCTION_SPAN_NAME_FALLBACK, addNonEnumerableProperty, getClient, hasSpanStreamingEnabled, startSpan } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, BUGTRACK_ORIGIN, CODE_FUNCTION_NAME, HTTP_REQUEST_METHOD, HTTP_ROUTE } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { sendErrorToBugTrack } from "./utils.js";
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
		addNonEnumerableProperty(event, "__bugtrack_wrapped__", true);
		const client = getClient();
		const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
		try {
			return await startSpan({
				name: hasSpanStreaming ? httpMethod || FUNCTION_SPAN_NAME_FALLBACK : methodAndRoute,
				attributes: {
					[BUGTRACK_OP]: FUNCTION,
					[CODE_FUNCTION_NAME]: httpMethod,
					[BUGTRACK_ORIGIN]: "auto.function.sveltekit",
					[HTTP_REQUEST_METHOD]: httpMethod,
					[HTTP_ROUTE]: routeId,
					...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: methodAndRoute }
				},
				onlyIfParent: true
			}, () => wrappingTarget.apply(thisArg, args));
		} catch (e) {
			sendErrorToBugTrack(e, "server_route");
			throw e;
		} finally {
			await flushIfServerless();
		}
	} });
}
export { wrapServerRouteWithBugTrack };

//# sourceMappingURL=serverRoute.js.map