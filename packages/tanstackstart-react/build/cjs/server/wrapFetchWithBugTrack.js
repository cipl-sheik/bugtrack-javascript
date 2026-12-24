let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_node = require("@bugtrack/node");
const require_routeParametrization = require("./routeParametrization.js");
// src/server/wrapFetchWithBugTrack.ts
const SDK_NAME = "bugtrack.javascript.tanstackstart-react";
/**
* This function optimistically assumes that the HTML coming in chunks will not be split
* within the <head> tag. If this still happens, we simply won't replace anything.
*/
function addMetaTagToHead(htmlChunk, metaTagsStr) {
	if (typeof htmlChunk !== "string" || !metaTagsStr) return htmlChunk;
	if (htmlChunk.includes("\"bugtrack-trace\"")) return htmlChunk;
	let replaced = false;
	return htmlChunk.replace(/"[^"]*"|'[^']*'|(<head>)/g, (match, headTag) => {
		if (headTag && !replaced) {
			replaced = true;
			return `<head>${metaTagsStr}`;
		}
		return match;
	});
}
function injectMetaTagsInResponse(originalResponse) {
	try {
		if (!originalResponse.headers.get("content-type")?.startsWith("text/html")) return originalResponse;
		const originalBody = originalResponse.body;
		if (!originalBody) return originalResponse;
		const metaTagsStr = (0, _bugtrack_core.getTraceMetaTags)();
		const decoder = new TextDecoder();
		const newResponseStream = new ReadableStream({ start: async (controller) => {
			const body = originalBody;
			async function* bodyReporter() {
				try {
					for await (const chunk of body) yield chunk;
				} catch (e) {
					(0, _bugtrack_node.captureException)(e, { mechanism: {
						type: "auto.http.tanstackstart",
						handled: false
					} });
					throw e;
				}
			}
			let errored = false;
			try {
				for await (const chunk of bodyReporter()) {
					const modifiedHtml = addMetaTagToHead(typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true }), metaTagsStr);
					controller.enqueue(new TextEncoder().encode(modifiedHtml));
				}
			} catch (e) {
				errored = true;
				controller.error(e);
			} finally {
				if (!errored) controller.close();
			}
		} });
		return new Response(newResponseStream, {
			status: originalResponse.status,
			statusText: originalResponse.statusText,
			headers: new Headers(originalResponse.headers)
		});
	} catch (e) {
		(0, _bugtrack_node.captureException)(e, { mechanism: {
			type: "auto.http.tanstackstart",
			handled: false
		} });
		throw e;
	}
}
/**
* This function can be used to wrap the server entry request handler to add tracing to server-side functionality.
* You must explicitly define a server entry point in your application for this to work. This is done by passing the request handler to the `createServerEntry` function.
* For more information about the server entry point, see the [TanStack Start documentation](https://tanstack.com/start/docs/server-entry).
*
* @example
* ```ts
* import { wrapFetchWithBugTrack } from '@bugtrack/tanstackstart-react';
*
* import handler, { createServerEntry } from '@tanstack/react-start/server-entry';
* import type { ServerEntry } from '@tanstack/react-start/server-entry';
*
* const requestHandler: ServerEntry = wrapFetchWithBugTrack({
*  fetch(request, opts) {
*    return handler.fetch(request, opts);
*  },
* });
*
* export default serverEntry = createServerEntry(requestHandler);
* ```
*
* @param serverEntry - request handler to wrap
* @returns - wrapped request handler
*/
function wrapFetchWithBugTrack(serverEntry) {
	if (serverEntry.fetch) serverEntry.fetch = new Proxy(serverEntry.fetch, { async apply(target, thisArg, args) {
		try {
			const sdk = (0, _bugtrack_core.getClient)()?.getOptions()._metadata?.sdk;
			if (sdk && sdk.name !== SDK_NAME) {
				sdk.name = SDK_NAME;
				sdk.packages = [{
					name: "npm:@bugtrack/tanstackstart-react",
					version: _bugtrack_core.SDK_VERSION
				}, ...sdk.packages || []];
			}
			const request = args[0];
			const url = new URL(request.url);
			const method = request.method || "GET";
			if (url.pathname.includes("_serverFn")) return await target.apply(thisArg, args);
			if (typeof __BUGTRACK_ROUTE_PATTERNS__ !== "undefined") require_routeParametrization.updateSpanWithRouteParametrization(method, url.pathname, __BUGTRACK_ROUTE_PATTERNS__);
			return injectMetaTagsInResponse(await target.apply(thisArg, args));
		} finally {
			await (0, _bugtrack_core_server.flushIfServerless)();
		}
	} });
	return serverEntry;
}
exports.wrapFetchWithBugTrack = wrapFetchWithBugTrack;

//# sourceMappingURL=wrapFetchWithBugTrack.js.map