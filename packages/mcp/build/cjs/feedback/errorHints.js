let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
const require_captureFeedback = require("./captureFeedback.js");
// src/feedback/errorHints.ts
const JSON_RPC_CLIENT_ERROR_CODES = /* @__PURE__ */ new Set([
	-32700,
	-32600,
	-32601,
	-32602,
	-32002
]);
const hintRequestHandlers = /* @__PURE__ */ new WeakSet();
/**
* The default `errorHints` filter. Hints on error results the tool returned, and on errors it threw unless they are
* an upstream HTTP 4xx or a JSON-RPC client error, which are not the server's to fix.
*
* @example
* ```ts
* mcpFeedbackIntegration({
*   errorHints: context => shouldHintFeedback(context) && !(context.error instanceof CustomError),
* });
* ```
*/
function shouldHintFeedback({ error }) {
	if (!(0, _bugtrack_core.isObjectLike)(error)) return true;
	const response = error["response"];
	const status = error["status"] ?? error["statusCode"] ?? ((0, _bugtrack_core.isObjectLike)(response) ? response["status"] : void 0);
	if (typeof status === "number" && status >= 400 && status < 500) return false;
	const code = error["code"];
	return !(typeof code === "number" && JSON_RPC_CLIENT_ERROR_CODES.has(code));
}
/**
* Adds the feedback hint to the errors of every other tool on the server, registered before or after.
* The hint goes into the error result the client gets; thrown errors are not modified.
* Does nothing without a server, or when `errorHints` is `false`. Needs the server to be wrapped with
* `wrapMcpServerWithBugTrack`, which records each tool call on its request.
*/
function addErrorHints(feedbackTool, errorHints) {
	const server = feedbackTool.server;
	if (!server || errorHints === false) return;
	const feedbackToolName = feedbackTool.name;
	const filter = typeof errorHints === "function" ? errorHints : shouldHintFeedback;
	const hintMarker = `with \`${feedbackToolName}\``;
	const shouldHint = (context) => context.toolName !== feedbackToolName && require_captureFeedback.isFeedbackAvailable() && require_captureFeedback.isFeedbackToolVisible(server, feedbackToolName) && !mentions(context.response, hintMarker) && filter(context);
	const defaultHint = require_captureFeedback.formatFeedbackHint(feedbackToolName, feedbackTool.recipient);
	wrapToolCallHandler(server, defaultHint, shouldHint);
	for (const method of ["registerTool", "tool"]) {
		if (typeof server[method] !== "function") continue;
		(0, _bugtrack_core.fill)(server, method, (original) => {
			return function(...args) {
				const registered = original.apply(this, args);
				wrapToolCallHandler(server, defaultHint, shouldHint);
				return registered;
			};
		});
	}
}
/**
* Wraps the SDK's `tools/call` handler, so every error result the client gets ends with the hint. Appending after the
* SDK keeps its own changes to the result, such as its text for `structuredContent`.
*/
function wrapToolCallHandler(server, defaultHint, shouldHint) {
	const handlers = getRequestHandlers(server);
	const handler = handlers?.get("tools/call");
	if (!handlers || typeof handler !== "function" || hintRequestHandlers.has(handler)) return;
	let warned = false;
	const wrapped = async function(request, context) {
		const result = await handler.call(this, request, context);
		const mcpRequest = require_captureFeedback.getMcpRequest();
		if (!mcpRequest && !warned) {
			warned = true;
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("[MCP] Feedback hints need the server to be wrapped with `wrapMcpServerWithBugTrack`.");
		}
		const toolCall = mcpRequest?.["toolCall"];
		if (!(0, _bugtrack_core.isObjectLike)(toolCall) || !isErrorResult(result)) return result;
		const hintContext = {
			toolName: getToolName(request),
			response: result
		};
		if ("thrown" in toolCall) hintContext.error = toolCall["thrown"];
		let decision;
		try {
			decision = shouldHint(hintContext);
		} catch {
			return result;
		}
		if (!decision) return result;
		return withHint(result, typeof decision === "string" ? decision : defaultHint);
	};
	hintRequestHandlers.add(wrapped);
	handlers.set("tools/call", wrapped);
}
function getRequestHandlers(server) {
	const protocol = server["server"];
	const handlers = (0, _bugtrack_core.isObjectLike)(protocol) ? protocol["_requestHandlers"] : void 0;
	return handlers instanceof Map ? handlers : void 0;
}
function withHint(result, hint) {
	return {
		...result,
		content: [...result.content, {
			type: "text",
			text: hint
		}]
	};
}
function getToolName(request) {
	const params = (0, _bugtrack_core.isObjectLike)(request) ? request["params"] : void 0;
	const name = (0, _bugtrack_core.isObjectLike)(params) ? params["name"] : void 0;
	return typeof name === "string" ? name : "";
}
function mentions(result, text) {
	return result.content.some((block) => (0, _bugtrack_core.isObjectLike)(block) && typeof block["text"] === "string" && block["text"].includes(text));
}
function isErrorResult(result) {
	return (0, _bugtrack_core.isObjectLike)(result) && result["isError"] === true && Array.isArray(result["content"]);
}
exports.addErrorHints = addErrorHints;
exports.shouldHintFeedback = shouldHintFeedback;

//# sourceMappingURL=errorHints.js.map