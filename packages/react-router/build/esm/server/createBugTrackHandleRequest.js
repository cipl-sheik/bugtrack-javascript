import { _INTERNAL_safeUnref } from "@bugtrack/core/server";
import React from "react";
import { PassThrough } from "stream";
import { getMetaTagTransformer } from "./getMetaTagTransformer.js";
import { createBugTrackHandleRequestWebStream } from "./createBugTrackHandleRequestWebStream.js";
import { wrapBugTrackHandleRequest } from "./wrapBugTrackHandleRequest.js";
// src/server/createBugTrackHandleRequest.tsx
function createBugTrackHandleRequest(options) {
	if ("renderToReadableStream" in options) return createBugTrackHandleRequestWebStream(options);
	const { streamTimeout = 1e4, renderToPipeableStream, ServerRouter, createReadableStreamFromReadable, botRegex = /bot|crawler|spider|googlebot|chrome-lighthouse|baidu|bing|google|yahoo|lighthouse/i, getNonce } = options;
	return wrapBugTrackHandleRequest(function handleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext) {
		return new Promise((resolve, reject) => {
			let shellRendered = false;
			const userAgent = request.headers.get("user-agent");
			const isBot = typeof userAgent === "string" && botRegex.test(userAgent);
			const isSpaMode = !!routerContext.isSpaMode;
			const readyOption = isBot || isSpaMode ? "onAllReady" : "onShellReady";
			const nonce = getNonce?.({
				request,
				loadContext
			});
			const app = /* @__PURE__ */ React.createElement(ServerRouter, {
				context: routerContext,
				url: request.url,
				nonce
			});
			const { pipe, abort } = renderToPipeableStream(app, {
				nonce,
				[readyOption]() {
					shellRendered = true;
					const body = new PassThrough();
					const stream = createReadableStreamFromReadable(body);
					responseHeaders.set("Content-Type", "text/html");
					resolve(new Response(stream, {
						headers: responseHeaders,
						status: responseStatusCode
					}));
					pipe(getMetaTagTransformer(body));
				},
				onShellError(error) {
					reject(error);
				},
				onError(error) {
					responseStatusCode = 500;
					if (shellRendered) console.error(error);
				}
			});
			_INTERNAL_safeUnref(setTimeout(abort, streamTimeout));
		});
	});
}
export { createBugTrackHandleRequest };

//# sourceMappingURL=createBugTrackHandleRequest.js.map