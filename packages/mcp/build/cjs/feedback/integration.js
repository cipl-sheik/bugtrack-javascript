let _bugtrack_core = require("@bugtrack/core");
const require_addFeedbackTool = require("./addFeedbackTool.js");
// src/feedback/integration.ts
const INTEGRATION_NAME = "McpFeedback";
const _mcpFeedbackIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if ((0, _bugtrack_core.getClient)() !== client) {
				(0, _bugtrack_core.consoleSandbox)(() => {
					console.warn("[BugTrack] `mcpFeedbackIntegration` is off: `@bugtrack/mcp` is on a different version than your BugTrack SDK. Keep all `@bugtrack/*` packages on the same version.");
				});
				return;
			}
			client.on("afterWrapMcpServer", (server) => {
				require_addFeedbackTool.addFeedbackTool(server, options);
			});
		}
	};
});
/**
* Adds a tool that lets agents report friction with the server's tools to every MCP SDK `McpServer` that
* `wrapMcpServerWithBugTrack` wraps, automatically or by hand. Reports are sent to BugTrack as User Feedback, tagged with
* `feedback.kind`, `feedback.impact` and `feedback.tool`.
*
* Errors from the server's other tools also tell the agent about the feedback tool, unless `errorHints` is `false`.
* Successful results are never modified; use `withFeedbackHint` to add the hint to those yourself.
* Without a DSN the integration does not set up, so no tool is added. `serverName` defaults to the server's title or
* name. A server that already has a tool with the feedback tool's name is left as it is.
*
* @example
* ```ts
* BugTrack.init({
*   dsn,
*   integrations: [mcpFeedbackIntegration({ serverName: 'Acme' })],
* });
*
* // Wrapped automatically, or with `BugTrack.wrapMcpServerWithBugTrack(server)`.
* const server = new McpServer({ name: 'acme', version: '1.0.0' });
* ```
*/
const mcpFeedbackIntegration = (0, _bugtrack_core.defineIntegration)(_mcpFeedbackIntegration);
exports.mcpFeedbackIntegration = mcpFeedbackIntegration;

//# sourceMappingURL=integration.js.map