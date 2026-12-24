import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_REQUEST_METHOD, URL_PATH } from "@bugtrack/conventions/attributes";
import { MIDDLEWARE } from "@bugtrack/conventions/op";
import { SPAN_STATUS_ERROR, SPAN_STATUS_OK, captureException, debug, getClient, httpHeadersToSpanAttributes, startSpan, stripUrlQueryAndFragment } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
// src/runtime/hooks/wrapMiddlewareHandler.ts
/**
* Wraps a middleware handler with BugTrack instrumentation.
*
* @param handler The middleware handler.
* @param fileName The name of the middleware file.
*/
function wrapMiddlewareHandlerWithBugTrack(handler, fileName) {
	if (!isEventHandlerObject(handler)) return wrapEventHandler(handler, fileName);
	const handlerObj = handler;
	const result = {
		...handlerObj,
		...handlerObj.handler && { handler: wrapEventHandler(handlerObj.handler, fileName) }
	};
	if (result.onRequest) result.onRequest = normalizeHandlers(result.onRequest, (h, index) => wrapEventHandler(h, fileName, "onRequest", index));
	if (result.onBeforeResponse) result.onBeforeResponse = normalizeHandlers(result.onBeforeResponse, (h, index) => wrapResponseHandler(h, fileName, index));
	if (result.middleware?.length) result.middleware = result.middleware.map((h, index) => wrapEventHandler(h, fileName, "middleware", index));
	return result;
}
/**
* Wraps a callable event handler with BugTrack instrumentation.
*/
function wrapEventHandler(handler, middlewareName, hookName, index) {
	return async (event) => {
		debug.log(`BugTrack middleware: ${middlewareName}${hookName ? `.${hookName}` : ""} handling ${event.path}`);
		return withSpan(() => handler(event), getSpanAttributes(event, middlewareName, hookName, index), middlewareName, hookName);
	};
}
/**
* Wraps a middleware response handler with BugTrack instrumentation (h3 v1 only).
*/
function wrapResponseHandler(handler, middlewareName, index) {
	return async (event, response) => {
		debug.log(`BugTrack middleware: ${middlewareName}.onBeforeResponse handling ${event.path}`);
		return withSpan(() => handler(event, response), getSpanAttributes(event, middlewareName, "onBeforeResponse", index), middlewareName, "onBeforeResponse");
	};
}
/**
* Wraps a middleware or event handler execution with a span.
*/
function withSpan(handler, attributes, middlewareName, hookName) {
	const spanName = hookName && hookName !== "handler" ? `${middlewareName}.${hookName}` : middlewareName;
	return startSpan({
		name: spanName,
		attributes
	}, async (span) => {
		try {
			const result = await handler();
			span.setStatus({ code: SPAN_STATUS_OK });
			return result;
		} catch (error) {
			span.setStatus({
				code: SPAN_STATUS_ERROR,
				message: "internal_error"
			});
			captureException(error, { mechanism: {
				handled: false,
				type: attributes[BUGTRACK_ORIGIN]
			} });
			throw error;
		} finally {
			await flushIfServerless();
		}
	});
}
/**
* Takes a list of handlers and wraps them with the normalizer function.
*/
function normalizeHandlers(handlers, normalizer) {
	return Array.isArray(handlers) ? handlers.map((handler, index) => normalizer(handler, index)) : normalizer(handlers);
}
/**
* Gets the span attributes for the middleware handler based on the event.
*/
function getSpanAttributes(event, middlewareName, hookName, index) {
	const attributes = {
		[BUGTRACK_OP]: MIDDLEWARE,
		[BUGTRACK_SEGMENT_NAME_SOURCE]: "custom",
		[BUGTRACK_ORIGIN]: "auto.middleware.nuxt",
		"nuxt.middleware.name": middlewareName,
		"nuxt.middleware.hook.name": hookName ?? "handler"
	};
	if (typeof index === "number") attributes["nuxt.middleware.hook.index"] = index;
	const eventH3v2 = event;
	const method = event.method ?? eventH3v2?.req?.method;
	const path = event.path ?? eventH3v2?.url?.pathname;
	if (method) attributes[HTTP_REQUEST_METHOD] = method;
	if (path) attributes[URL_PATH] = stripUrlQueryAndFragment(path);
	let headers = event.node?.req?.headers || {};
	if (!Object.keys(headers).length && eventH3v2?.req?.headers instanceof Headers) headers = Object.fromEntries(eventH3v2?.req.headers.entries());
	const client = getClient();
	if (client) Object.assign(attributes, httpHeadersToSpanAttributes(headers, client.getDataCollectionOptions()));
	return attributes;
}
/**
* Checks if the handler is an event handler object, util for type narrowing.
*/
function isEventHandlerObject(handler) {
	return typeof handler !== "function";
}
export { wrapMiddlewareHandlerWithBugTrack };
