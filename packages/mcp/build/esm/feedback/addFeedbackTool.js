import { debug, isObjectLike } from "@bugtrack/core";
import { wrapMcpServerWithBugTrack } from "@bugtrack/core/server";
import { createFeedbackTool } from "./createFeedbackTool.js";
import { DEBUG_BUILD } from "../debug-build.js";
import "./captureFeedback.js";
// src/feedback/addFeedbackTool.ts
/**
* Registers a tool on an MCP server that lets agents report friction with the server's tools.
* Reports are sent to BugTrack as User Feedback, tagged with `feedback.kind`, `feedback.impact` and `feedback.tool`.
*
* Errors from the server's other tools also tell the agent about the feedback tool, unless `errorHints` is `false`.
* Successful results are never modified; use `withFeedbackHint` to add the hint to those yourself.
* The server is wrapped with `wrapMcpServerWithBugTrack` if it isn't yet, which the hints need, so it also gets MCP spans and
* captured tool errors.
* `serverName` defaults to the server's title or name.
* It can be called before `BugTrack.init()`: without a client, the tool returns an error and other tools' errors get no hint.
* Does nothing when the server already has a tool with that name, such as one `mcpFeedbackIntegration` registered.
*
* @example
* ```ts
* const server = BugTrack.wrapMcpServerWithBugTrack(new McpServer({ name: 'acme', version: '1.0.0' }));
* addFeedbackTool(server, { serverName: 'Acme' });
*
* // In a tool whose search came back empty
* return withFeedbackHint({ content }, 'If this stays empty after you broaden the query');
* ```
*/
function addFeedbackTool(mcpServer, options = {}) {
	const server = mcpServer;
	if (typeof server.registerTool !== "function" || !isObjectLike(server._registeredTools)) {
		DEBUG_BUILD && debug.warn("[MCP] Could not register the feedback tool: the server is not an MCP SDK `McpServer`.");
		return;
	}
	wrapMcpServerWithBugTrack(mcpServer);
	const name = options.name ?? "submit_feedback";
	if (name in server._registeredTools) {
		DEBUG_BUILD && debug.log(`[MCP] Skipped the feedback tool: the server already has a tool named \`${name}\`.`);
		return;
	}
	const tool = createFeedbackTool({
		...options,
		serverName: options.serverName ?? getServerName(mcpServer),
		server: mcpServer
	});
	server.registerTool(tool.name, tool.config, tool.handler);
}
function getServerName(server) {
	const protocol = server["server"];
	const serverInfo = isObjectLike(protocol) ? protocol["_serverInfo"] : void 0;
	if (!isObjectLike(serverInfo)) return;
	const name = serverInfo["title"] ?? serverInfo["name"];
	return typeof name === "string" && name ? name : void 0;
}
export { addFeedbackTool };

//# sourceMappingURL=addFeedbackTool.js.map