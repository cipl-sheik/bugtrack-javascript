/**
 * Adds tracing for MCP servers built with the MCP SDK (`@modelcontextprotocol/sdk` >=1.9.0 <2,
 * `@modelcontextprotocol/server` >=2 <3), without wrapping them in `wrapMcpServerWithBugTrack`. Requires the BugTrack
 * runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const mcpServerIntegration: () => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=mcp-server.d.ts.map