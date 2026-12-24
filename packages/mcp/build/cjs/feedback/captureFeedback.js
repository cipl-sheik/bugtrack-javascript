const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let zod_v4 = require("zod/v4");
zod_v4 = require_runtime.__toESM(zod_v4);
// src/feedback/captureFeedback.ts
/**
* The feedback tool's name when no other is given.
*/
const DEFAULT_FEEDBACK_TOOL_NAME = "submit_feedback";
const MAX_FEEDBACK_MESSAGE_LENGTH = 4096;
const PLACEHOLDER_DESCRIPTIONS = /* @__PURE__ */ new Set([
	"",
	"na",
	"none",
	"noop",
	"null",
	"placeholder",
	"tbd",
	"test",
	"todo",
	"undefined"
]);
const SCRUB_PATTERNS = [
	[/\bsk-[A-Za-z0-9_-]{20,}/g, "[REDACTED_API_KEY]"],
	[/\bBearer\s+[a-zA-Z0-9\-._~+/]+={0,}/g, "Bearer [REDACTED_TOKEN]"],
	[/\bbtk_[a-zA-Z0-9_]+\b/g, "[REDACTED_BUGTRACK_TOKEN]"],
	[/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[REDACTED_EMAIL]"]
];
/**
* Input schema of the feedback tool, as a zod raw shape.
*/
const feedbackInputSchema = {
	task: zod_v4.string().trim().min(1).max(200).describe("A short phrase naming what the user asked you to do."),
	kind: zod_v4.enum([
		"missing",
		"broken",
		"confusing",
		"idea"
	]).describe("missing: no tool could do it; broken: a tool failed or returned something wrong; confusing: a tool or its docs were unclear; idea: a suggestion."),
	impact: zod_v4.enum([
		"blocked",
		"worked_around",
		"friction"
	]).describe("blocked: you could not finish; worked_around: you finished another way; friction: you finished, but it was harder than it should be."),
	description: zod_v4.string().trim().min(1).max(4096).describe("What you tried, including tool calls and any error, and what went wrong."),
	toolName: zod_v4.string().trim().max(100).optional().describe("The tool the feedback is about, if any.")
};
/**
* Output schema of the feedback tool, as a zod raw shape.
*/
const feedbackOutputSchema = { feedbackId: zod_v4.string().describe("ID of the feedback sent to BugTrack.") };
/**
* Returns the feedback tool's description.
*/
function getFeedbackToolDescription(options = {}) {
	return `Report friction with ${options.serverName ? `the ${options.serverName} server` : "this MCP server"} to its maintainers: a missing tool, a tool that failed or returned wrong data, a confusing tool, or an idea. Call it at most once per task, only when one of its tools was missing, failed, or got in the way. Skip it if the task went fine or did not need this server; never use it to log progress or to test it. Do not include secrets or personal data.`;
}
/**
* Whether the feedback tool can deliver reports, which needs a BugTrack client with a DSN.
*/
function isFeedbackAvailable() {
	return !!(0, _bugtrack_core.getClient)()?.getDsn();
}
/**
* Sends a report the agent made through the feedback tool to BugTrack as User Feedback.
*
* Returns an error for the agent instead while BugTrack has no client, since the report would be dropped, and when the
* description is filler, such as `test` or `N/A`.
*/
function captureAgentFeedback(feedback, options = {}) {
	if (!isFeedbackAvailable()) return {
		ok: false,
		error: "Feedback isn't available on this server."
	};
	if (isPlaceholder(feedback.description)) return {
		ok: false,
		error: "`description` is a placeholder. Describe what you tried and what went wrong, or skip this tool if there is nothing to report."
	};
	const lines = [`Task: ${feedback.task}`];
	if (feedback.toolName) lines.push(`Tool: ${feedback.toolName}`);
	lines.push("", feedback.description);
	let message = scrubSensitiveText(lines.join("\n"));
	if (options.scrub) message = options.scrub(message);
	return {
		ok: true,
		feedbackId: (0, _bugtrack_core.captureFeedback)({
			source: "mcp_agent",
			name: getFeedbackName(options),
			message: message.slice(0, MAX_FEEDBACK_MESSAGE_LENGTH),
			tags: {
				"feedback.kind": feedback.kind,
				"feedback.impact": feedback.impact,
				...feedback.toolName ? { "feedback.tool": feedback.toolName } : {}
			}
		})
	};
}
/**
* The feedback tool from the last `addFeedbackTool` or `createFeedbackTool` call. Used outside the tool calls of a
* server that has one, where the last call wins.
*/
let registeredTool;
/**
* Every feedback tool by its handler, to find the one registered on the server of the current request.
*/
const feedbackToolsByHandler = /* @__PURE__ */ new WeakMap();
/**
* Records the tool `addFeedbackTool` or `createFeedbackTool` made, so `feedbackHint` and `withFeedbackHint` use it.
*/
function setRegisteredFeedbackTool(tool, handler) {
	registeredTool = tool;
	feedbackToolsByHandler.set(handler, tool);
}
function getFeedbackTool() {
	return getRequestServerFeedbackTool() ?? registeredTool;
}
/**
* The object `wrapMcpServerWithBugTrack` keeps on each request's isolation scope.
*/
function getMcpRequest() {
	const request = (0, _bugtrack_core.getIsolationScope)().getScopeData().sdkProcessingMetadata["mcpRequest"];
	return (0, _bugtrack_core.isObjectLike)(request) ? request : void 0;
}
/**
* The feedback tool registered on the server handling the current request, which `wrapMcpServerWithBugTrack` keeps on
* the request's isolation scope, so each server's tool calls name its own feedback tool.
*/
function getRequestServerFeedbackTool() {
	const request = getMcpRequest();
	const server = request && (0, _bugtrack_core.isObjectLike)(request["server"]) ? request["server"] : void 0;
	const tools = server?.["_registeredTools"];
	if (!(0, _bugtrack_core.isObjectLike)(tools)) return;
	for (const entry of Object.values(tools)) {
		const callback = (0, _bugtrack_core.isObjectLike)(entry) ? entry["handler"] ?? entry["callback"] : void 0;
		const tool = typeof callback === "function" ? feedbackToolsByHandler.get((0, _bugtrack_core.getOriginalFunction)(callback) ?? callback) : void 0;
		if (tool) return {
			...tool,
			server
		};
	}
}
/**
* Whether the tool is registered and enabled on the server, so agents can call it.
* Both MCP SDKs skip tools with `enabled: false` in `tools/list` and `tools/call`.
* True without a server, or for one that does not keep its tools in `_registeredTools`.
*/
function isFeedbackToolVisible(server, name) {
	const tools = server?.["_registeredTools"];
	if (!(0, _bugtrack_core.isObjectLike)(tools)) return true;
	const tool = tools[name];
	return (0, _bugtrack_core.isObjectLike)(tool) && tool["enabled"] !== false;
}
/**
* Returns the sentence that points the agent at the tool `addFeedbackTool` or `createFeedbackTool` made, for tool errors.
* Empty until one of them made the tool, while BugTrack has no client, and while the tool is not registered or is
* disabled on the server given to them, so agents are never sent to a tool they cannot call.
* `condition` defaults to "If this keeps failing after you adjust your request".
*
* @example
* ```ts
* throw new Error(`Index is rebuilding. ${feedbackHint('If this keeps failing after the rebuild')}`);
* ```
*/
function feedbackHint(condition) {
	const tool = getFeedbackTool();
	if (!tool || !isFeedbackAvailable() || !isFeedbackToolVisible(tool.server, tool.name)) return "";
	return formatFeedbackHint(tool.name, tool.recipient, condition);
}
/**
* Builds the hint for a given tool, without checking that feedback is available.
*/
function formatFeedbackHint(toolName, recipient = "this server's team", condition = "If this keeps failing after you adjust your request") {
	return `${condition}, report it to ${recipient} with \`${toolName}\`.`;
}
/**
* Returns a copy of `result` with `feedbackHint` as an extra text block. `structuredContent` and the existing content
* are left as they are. The result is returned unchanged when `feedbackHint` is empty.
*
* @example
* ```ts
* // In a tool whose search came back empty
* return withFeedbackHint({ content }, 'If this stays empty after you broaden the query');
* ```
*/
function withFeedbackHint(result, condition) {
	const text = feedbackHint(condition);
	return text ? {
		...result,
		content: [...result.content ?? [], {
			type: "text",
			text
		}]
	} : result;
}
function isPlaceholder(text) {
	return PLACEHOLDER_DESCRIPTIONS.has(text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""));
}
function scrubSensitiveText(text) {
	return SCRUB_PATTERNS.reduce((scrubbed, [pattern, replacement]) => scrubbed.replace(pattern, replacement), text);
}
function getFeedbackName(options) {
	const agent = options.clientName ? `MCP agent (${options.clientName})` : "MCP agent";
	if (!(0, _bugtrack_core.getClient)()?.getDataCollectionOptions().userInfo) return agent;
	const userId = options.userId ?? (0, _bugtrack_core.getCombinedScopeData)((0, _bugtrack_core.getIsolationScope)(), (0, _bugtrack_core.getCurrentScope)()).user.id;
	return userId ? `${agent} for user ${userId}` : agent;
}
exports.DEFAULT_FEEDBACK_TOOL_NAME = DEFAULT_FEEDBACK_TOOL_NAME;
exports.captureAgentFeedback = captureAgentFeedback;
exports.feedbackHint = feedbackHint;
exports.feedbackInputSchema = feedbackInputSchema;
exports.feedbackOutputSchema = feedbackOutputSchema;
exports.formatFeedbackHint = formatFeedbackHint;
exports.getFeedbackToolDescription = getFeedbackToolDescription;
exports.getMcpRequest = getMcpRequest;
exports.isFeedbackAvailable = isFeedbackAvailable;
exports.isFeedbackToolVisible = isFeedbackToolVisible;
exports.setRegisteredFeedbackTool = setRegisteredFeedbackTool;
exports.withFeedbackHint = withFeedbackHint;

//# sourceMappingURL=captureFeedback.js.map