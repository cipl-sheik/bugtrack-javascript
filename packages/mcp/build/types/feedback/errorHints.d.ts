import type { RegisteredFeedbackTool } from './captureFeedback';
/**
 * A tool result with `isError: true`.
 */
export interface ToolErrorResult {
    isError: true;
    content: unknown[];
    [key: string]: unknown;
}
/**
 * What `errorHints` gets for a tool call that failed.
 */
export interface ErrorHintContext {
    toolName: string;
    /**
     * The error result the client gets: the one the tool returned, or the one the MCP SDK built from a thrown error.
     */
    response: ToolErrorResult;
    /**
     * The error the tool threw. Absent when the tool returned the error result.
     */
    error?: unknown;
}
/**
 * Decides whether a failed tool call points the agent at the feedback tool. Return `true` for the default hint, a
 * string to use as the whole hint, or `false` or an empty string for no hint. To only change when the agent should
 * report it, return `feedbackHint(condition)`.
 *
 * @example
 * ```ts
 * mcpFeedbackIntegration({
 *   errorHints: context => shouldHintFeedback(context) && feedbackHint('If the order ID is right'),
 * });
 * ```
 */
export type ErrorHintFilter = (context: ErrorHintContext) => boolean | string;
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
export declare function shouldHintFeedback({ error }: ErrorHintContext): boolean;
/**
 * Adds the feedback hint to the errors of every other tool on the server, registered before or after.
 * The hint goes into the error result the client gets; thrown errors are not modified.
 * Does nothing without a server, or when `errorHints` is `false`. Needs the server to be wrapped with
 * `wrapMcpServerWithBugTrack`, which records each tool call on its request.
 */
export declare function addErrorHints(feedbackTool: RegisteredFeedbackTool, errorHints: boolean | ErrorHintFilter | undefined): void;
//# sourceMappingURL=errorHints.d.ts.map