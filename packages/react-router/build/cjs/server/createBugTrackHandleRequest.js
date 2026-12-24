const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_core_server = require("@bugtrack/core/server");
let react = require("react");
let stream = require("stream");
const require_getMetaTagTransformer = require("./getMetaTagTransformer.js");
const require_createBugTrackHandleRequestWebStream = require("./createBugTrackHandleRequestWebStream.js");
const require_wrapBugTrackHandleRequest = require("./wrapBugTrackHandleRequest.js");
react = require_runtime.__toESM(react);
// src/server/createBugTrackHandleRequest.tsx
function createBugTrackHandleRequest(options) {
	if ("renderToReadableStream" in options) return require_createBugTrackHandleRequestWebStream.createBugTrackHandleRequestWebStream(options);
	const { streamTimeout = 1e4, renderToPipeableStream, ServerRouter, createReadableStreamFromReadable, botRegex = /bot|crawler|spider|googlebot|chrome-lighthouse|baidu|bing|google|yahoo|lighthouse/i, getNonce } = options;
	return require_wrapBugTrackHandleRequest.wrapBugTrackHandleRequest(function handleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext) {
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
			const app = /* @__PURE__ */ react.default.createElement(ServerRouter, {
				context: routerContext,
				url: request.url,
				nonce
			});
			const { pipe, abort } = renderToPipeableStream(app, {
				nonce,
				[readyOption]() {
					shellRendered = true;
					const body = new stream.PassThrough();
					const stream$1 = createReadableStreamFromReadable(body);
					responseHeaders.set("Content-Type", "text/html");
					resolve(new Response(stream$1, {
						headers: responseHeaders,
						status: responseStatusCode
					}));
					pipe(require_getMetaTagTransformer.getMetaTagTransformer(body));
				},
				onShellError(error) {
					reject(error);
				},
				onError(error) {
					responseStatusCode = 500;
					if (shellRendered) console.error(error);
				}
			});
			(0, _bugtrack_core_server._INTERNAL_safeUnref)(setTimeout(abort, streamTimeout));
		});
	});
}
exports.createBugTrackHandleRequest = createBugTrackHandleRequest;

//# sourceMappingURL=createBugTrackHandleRequest.js.map