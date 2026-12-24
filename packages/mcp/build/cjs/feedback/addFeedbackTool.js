let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_createFeedbackTool = require("./createFeedbackTool.js");
const require_debug_build = require("../debug-build.js");
require("./captureFeedback.js");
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
	if (typeof server.registerTool !== "function" || !(0, _bugtrack_core.isObjectLike)(server._registeredTools)) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("[MCP] Could not register the feedback tool: the server is not an MCP SDK `McpServer`.");
		return;
	}
	(0, _bugtrack_core_server.wrapMcpServerWithBugTrack)(mcpServer);
	const name = options.name ?? "submit_feedback";
	if (name in server._registeredTools) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log(`[MCP] Skipped the feedback tool: the server already has a tool named \`${name}\`.`);
		return;
	}
	const tool = require_createFeedbackTool.createFeedbackTool({
		...options,
		serverName: options.serverName ?? getServerName(mcpServer),
		server: mcpServer
	});
	server.registerTool(tool.name, tool.config, tool.handler);
}
function getServerName(server) {
	const protocol = server["server"];
	const serverInfo = (0, _bugtrack_core.isObjectLike)(protocol) ? protocol["_serverInfo"] : void 0;
	if (!(0, _bugtrack_core.isObjectLike)(serverInfo)) return;
	const name = serverInfo["title"] ?? serverInfo["name"];
	return typeof name === "string" && name ? name : void 0;
}
exports.addFeedbackTool = addFeedbackTool;

//# sourceMappingURL=addFeedbackTool.js.map