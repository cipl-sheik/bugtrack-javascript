import type { McpFeedbackIntegrationOptions } from './integration';
/**
 * Options for `addFeedbackTool`.
 */
export type AddFeedbackToolOptions = McpFeedbackIntegrationOptions;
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
export declare function addFeedbackTool(mcpServer: object, options?: AddFeedbackToolOptions): void;
//# sourceMappingURL=addFeedbackTool.d.ts.map