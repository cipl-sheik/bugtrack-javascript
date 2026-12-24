import type { ErrorHintFilter } from './errorHints';
import type { AgentFeedback } from './captureFeedback';
import { feedbackInputSchema, feedbackOutputSchema } from './captureFeedback';
/**
 * Options of the feedback tool, shared by `createFeedbackTool` and `mcpFeedbackIntegration`.
 */
export interface FeedbackToolOptions {
    /**
     * Full name of the server, such as `Acme MCP`. The tool description then says "the {serverName} server" and the
     * hints say "report it to the {serverName} team". Defaults to "this MCP server".
     */
    serverName?: string | undefined;
    /**
     * Name of the tool. Defaults to `submit_feedback`.
     */
    name?: string | undefined;
    /**
     * Title clients show for the tool, such as in tool lists and approval prompts. Defaults to
     * `Submit Feedback to {serverName}`, or `Submit Feedback` without `serverName`.
     */
    title?: string | undefined;
    /**
     * Replaces the default tool description.
     */
    description?: string | undefined;
    /**
     * Extra scrubbing applied to each report's message. See `captureAgentFeedback`.
     */
    scrub?: ((message: string) => string) | undefined;
}
/**
 * Options for `createFeedbackTool`.
 */
export interface CreateFeedbackToolOptions extends FeedbackToolOptions {
    /**
     * The MCP server the tool is registered on. Each report then names the agent that sent it, and the server's
     * other tools get error hints.
     *
     * @deprecated Use `mcpFeedbackIntegration`, which registers the tool and adds the error hints for you.
     */
    server?: object | undefined;
    /**
     * Whether failed calls to the server's other tools point the agent at the feedback tool. Needs `server`.
     * Defaults to `shouldHintFeedback`, which hints unless the error the tool threw is an upstream HTTP 4xx or a
     * JSON-RPC client error. Pass a function to choose per failure, returning a string to use as the whole hint, or
     * `false` to turn the hints off.
     *
     * @deprecated Use `mcpFeedbackIntegration`, which takes the same option.
     */
    errorHints?: boolean | ErrorHintFilter | undefined;
}
interface FeedbackToolResultBase {
    content: Array<{
        type: 'text';
        text: string;
    }>;
    [key: string]: unknown;
}
/**
 * What the feedback tool's handler returns: an error, or the sent report's ID as `structuredContent`.
 * Two shapes, because MCP SDK v2 only accepts a handler for a tool with an `outputSchema` if every success carries
 * `structuredContent` and every error sets `isError: true`.
 */
export type FeedbackToolResult = (FeedbackToolResultBase & {
    isError: true;
}) | (FeedbackToolResultBase & {
    isError?: false;
    structuredContent: {
        feedbackId: string;
    };
});
/**
 * A feedback tool to register on an MCP server: `server.registerTool(tool.name, tool.config, tool.handler)`.
 */
export interface FeedbackToolDefinition {
    name: string;
    config: {
        title: string;
        description: string;
        inputSchema: typeof feedbackInputSchema;
        outputSchema: typeof feedbackOutputSchema;
        annotations: {
            readOnlyHint: boolean;
            destructiveHint: boolean;
            openWorldHint: boolean;
        };
    };
    /**
     * `context` is the handler context MCP SDK v2 passes, used to read the agent's name.
     */
    handler: (input: AgentFeedback, context?: unknown) => FeedbackToolResult;
}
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
export declare function createFeedbackTool(options?: CreateFeedbackToolOptions): FeedbackToolDefinition;
export {};
//# sourceMappingURL=createFeedbackTool.d.ts.map