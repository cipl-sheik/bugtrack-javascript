import { captureException, debug, filterCollectedUrl, getClient, getTraceMetaTags, isObjectLike } from "@bugtrack/core";
// src/runtime/utils.ts
/**
* Reads the request method and path off the event Nitro passes to its `error` hook.
*
* h3 v1 (Nitro v2) exposes `method` and `path` getters. h3 v2 (Nitro v3) has neither: the method lives
* on the web `Request` in `req`, and the path on the parsed `url`.
*/
function getEventRequestInfo(event) {
	if (!isObjectLike(event)) return {};
	const { method, path, req, url } = event;
	return {
		method: method ?? req?.method,
		path: path ?? url?.pathname
	};
}
/**
*  Extracts the relevant context information from the error context (H3Event in Nitro Error)
*  and created a structured context object.
*/
function extractErrorContext(errorContext) {
	const ctx = {};
	if (!errorContext) return ctx;
	if (errorContext.event) {
		const { method, path } = getEventRequestInfo(errorContext.event);
		ctx.method = method;
		ctx.path = filterCollectedUrl(path);
	}
	if (Array.isArray(errorContext.tags)) ctx.tags = errorContext.tags;
	return ctx;
}
/**
* Adds BugTrack tracing <meta> tags to the returned html page.
*
* Exported only for testing
*/
function addBugTrackTracingMetaTags(head, traceData) {
	const metaTags = getTraceMetaTags(traceData);
	if (head.some((tag) => tag.includes("meta") && tag.includes("bugtrack-trace"))) {
		debug.warn("Skipping addition of meta tags. BugTrack tracing meta tags are already present in HTML page. Make sure to only set up BugTrack once on the server-side. ");
		return;
	}
	if (metaTags) {
		debug.log("Adding BugTrack tracing meta tags to HTML page:", metaTags);
		head.push(metaTags);
	}
}
/**
* Whether the app created this 3xx or 4xx error on purpose, for example with `createError({ statusCode: 404 })`.
*
* h3 and Nuxt (since 4.6.4) wrap any other thrown error, such as a failed upstream request, and set `unhandled: true`.
*/
function isExpectedHttpError(error) {
	const { status, statusCode, unhandled } = error;
	const code = status ?? statusCode;
	return !unhandled && code !== void 0 && code >= 300 && code < 500;
}
/**
*  Reports an error to BugTrack. This function is similar to `attachErrorHandler` in `@bugtrack/vue`.
*  The Nuxt SDK does not register an error handler, but uses the Nuxt error hooks to report errors.
*
*  We don't want to use the error handling from `@bugtrack/vue` as it wraps the existing error handler, which leads to a 500 error: https://github.com/bugtrack/bugtrack-javascript/issues/12515
*/
function reportNuxtError(options) {
	const { error, instance, info } = options;
	const metadata = { info };
	if (instance?.$props) {
		const bugtrackClient = getClient();
		if ((bugtrackClient ? bugtrackClient.getOptions() : null)?.attachProps && instance.$props !== false) metadata.propsData = instance.$props;
	}
	captureException(error, {
		captureContext: { contexts: { nuxt: metadata } },
		mechanism: {
			handled: false,
			type: `auto.function.nuxt.${instance ? "vue" : "app"}-error`
		}
	});
}
export { addBugTrackTracingMetaTags, extractErrorContext, getEventRequestInfo, isExpectedHttpError, reportNuxtError };
