import { MCP_CLIENT_NAME } from "@bugtrack/conventions/attributes";
import { getActiveSpan, isObjectLike, spanToJSON } from "@bugtrack/core";
import { addErrorHints } from "./errorHints.js";
import { captureAgentFeedback, feedbackInputSchema, feedbackOutputSchema, getFeedbackToolDescription, setRegisteredFeedbackTool } from "./captureFeedback.js";
// src/feedback/createFeedbackTool.ts
const CLIENT_INFO_META_KEY = "io.modelcontextprotocol/clientInfo";
/**
* Creates a tool that lets agents report friction with an MCP server's tools, for servers that register tools
* themselves, such as through a catalog. Reports are sent to BugTrack as User Feedback, tagged with `feedback.kind`,
* `feedback.impact` and `feedback.tool`. `feedbackHint` and `withFeedbackHint` then use its name and `serverName`.
*
* It only builds the tool: register it yourself, and add hints to your errors with `feedbackHint`. For an MCP SDK
* `McpServer`, use `mcpFeedbackIntegration` instead, which does both for you.
*
* @example
* ```ts
* const tool = createFeedbackTool({ serverName: 'Acme' });
* server.registerTool(tool.name, tool.config, tool.handler);
* ```
*/
function createFeedbackTool(options = {}) {
	const server = options.server;
	const name = options.name ?? "submit_feedback";
	const recipient = options.serverName ? `the ${options.serverName} team` : void 0;
	const handler = (input, context) => {
		const result = captureAgentFeedback(input, {
			clientName: getClientName(server, context),
			scrub: options.scrub
		});
		if (!result.ok) return {
			isError: true,
			content: [{
				type: "text",
				text: result.error
			}]
		};
		return {
			content: [{
				type: "text",
				text: `Feedback sent (ID ${result.feedbackId}).`
			}],
			structuredContent: { feedbackId: result.feedbackId }
		};
	};
	const registered = {
		name,
		recipient,
		server
	};
	setRegisteredFeedbackTool(registered, handler);
	addErrorHints(registered, options.errorHints);
	return {
		name,
		config: {
			title: options.title ?? (options.serverName ? `Submit Feedback to ${options.serverName}` : "Submit Feedback"),
			description: options.description ?? getFeedbackToolDescription(options),
			inputSchema: feedbackInputSchema,
			outputSchema: feedbackOutputSchema,
			annotations: {
				readOnlyHint: false,
				destructiveHint: false,
				openWorldHint: true
			}
		},
		handler
	};
}
function getClientName(server, context) {
	const envelope = isObjectLike(context) && isObjectLike(context["mcpReq"]) ? context["mcpReq"]["envelope"] : void 0;
	const clientInfo = isObjectLike(envelope) ? envelope[CLIENT_INFO_META_KEY] : void 0;
	if (isObjectLike(clientInfo) && typeof clientInfo["name"] === "string") return clientInfo["name"];
	const serverClientName = server?.server?.getClientVersion?.()?.name;
	if (serverClientName) return serverClientName;
	const span = getActiveSpan();
	const spanClientName = span ? spanToJSON(span).attributes[MCP_CLIENT_NAME] : void 0;
	return typeof spanClientName === "string" ? spanClientName : void 0;
}
export { createFeedbackTool };

//# sourceMappingURL=createFeedbackTool.js.map