import { _INTERNAL_safeUnref } from "@bugtrack/core/server";
import React from "react";
import { injectTraceMetaTags } from "./injectTraceMetaTags.js";
import { wrapBugTrackHandleRequest } from "./wrapBugTrackHandleRequest.js";
// src/server/createBugTrackHandleRequestWebStream.tsx
/**
* Web Streams variant of `createBugTrackHandleRequest`, for runtimes without Node streams (e.g. Cloudflare Workers).
* Must not import any Node.js modules.
*/
function createBugTrackHandleRequestWebStream(options) {
	const { streamTimeout = 1e4, renderToReadableStream, ServerRouter, botRegex = /bot|crawler|spider|googlebot|chrome-lighthouse|baidu|bing|google|yahoo|lighthouse/i, getNonce } = options;
	return wrapBugTrackHandleRequest(async function handleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext) {
		let statusCode = responseStatusCode;
		let shellRendered = false;
		const userAgent = request.headers.get("user-agent");
		const isBot = typeof userAgent === "string" && botRegex.test(userAgent);
		const isSpaMode = !!routerContext.isSpaMode;
		const nonce = getNonce?.({
			request,
			loadContext
		});
		const app = /* @__PURE__ */ React.createElement(ServerRouter, {
			context: routerContext,
			url: request.url,
			nonce
		});
		const controller = new AbortController();
		const abortTimer = _INTERNAL_safeUnref(setTimeout(() => controller.abort(), streamTimeout));
		const abortRender = () => controller.abort(request.signal.reason);
		if (request.signal.aborted) abortRender();
		else request.signal.addEventListener("abort", abortRender, { once: true });
		const stopAbortHandling = () => {
			clearTimeout(abortTimer);
			request.signal.removeEventListener("abort", abortRender);
		};
		let body;
		try {
			body = await renderToReadableStream(app, {
				nonce,
				signal: controller.signal,
				onError(error) {
					statusCode = 500;
					if (shellRendered) console.error(error);
				}
			});
		} catch (error) {
			stopAbortHandling();
			throw error;
		}
		shellRendered = true;
		body.allReady.then(stopAbortHandling, stopAbortHandling);
		if (isBot || isSpaMode) await body.allReady;
		responseHeaders.set("Content-Type", "text/html");
		return new Response(injectTraceMetaTags(body), {
			headers: responseHeaders,
			status: statusCode
		});
	});
}
export { createBugTrackHandleRequestWebStream };

//# sourceMappingURL=createBugTrackHandleRequestWebStream.js.map