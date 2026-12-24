import * as z from 'zod/v4';
/**
 * The feedback tool's name when no other is given.
 */
export declare const DEFAULT_FEEDBACK_TOOL_NAME = "submit_feedback";
/**
 * The arguments an agent passes to the feedback tool.
 */
export interface AgentFeedback {
    task: string;
    kind: 'missing' | 'broken' | 'confusing' | 'idea';
    impact: 'blocked' | 'worked_around' | 'friction';
    description: string;
    toolName?: string | undefined;
}
/**
 * Input schema of the feedback tool, as a zod raw shape.
 */
export declare const feedbackInputSchema: {
    task: z.ZodString;
    kind: z.ZodEnum<{
        broken: "broken";
        confusing: "confusing";
        idea: "idea";
        missing: "missing";
    }>;
    impact: z.ZodEnum<{
        blocked: "blocked";
        friction: "friction";
        worked_around: "worked_around";
    }>;
    description: z.ZodString;
    toolName: z.ZodOptional<z.ZodString>;
};
/**
 * Output schema of the feedback tool, as a zod raw shape.
 */
export declare const feedbackOutputSchema: {
    feedbackId: z.ZodString;
};
/**
 * Options for `getFeedbackToolDescription`.
 */
export interface FeedbackToolDescriptionOptions {
    /**
     * Names the server in the description. Defaults to "this MCP server".
     */
    serverName?: string | undefined;
}
/**
 * Returns the feedback tool's description.
 */
export declare function getFeedbackToolDescription(options?: FeedbackToolDescriptionOptions): string;
/**
 * Options for `captureAgentFeedback`.
 */
export interface CaptureAgentFeedbackOptions {
    /**
     * Name of the agent client that sent the report, for example `cursor`. Shown as the feedback's name.
     */
    clientName?: string | undefined;
    /**
     * ID of the user the agent acts for. Defaults to the user set on the scope.
     * Left out of the feedback's name when `dataCollection.userInfo` is `false`.
     */
    userId?: string | undefined;
    /**
     * Runs after the built-in token and email scrubbing. Feedback events skip `beforeSend`, so remove sensitive data here.
     */
    scrub?: ((message: string) => string) | undefined;
}
/**
 * Result of `captureAgentFeedback`.
 */
export type CaptureAgentFeedbackResult = {
    ok: true;
    feedbackId: string;
} | {
    ok: false;
    error: string;
};
/**
 * Whether the feedback tool can deliver reports, which needs a BugTrack client with a DSN.
 */
export declare function isFeedbackAvailable(): boolean;
/**
 * Sends a report the agent made through the feedback tool to BugTrack as User Feedback.
 *
 * Returns an error for the agent instead while BugTrack has no client, since the report would be dropped, and when the
 * description is filler, such as `test` or `N/A`.
 */
export declare function captureAgentFeedback(feedback: AgentFeedback, options?: CaptureAgentFeedbackOptions): CaptureAgentFeedbackResult;
/**
 * The feedback tool `addFeedbackTool` or `createFeedbackTool` made, as the hints name it.
 */
export interface RegisteredFeedbackTool {
    name: string;
    recipient: string | undefined;
    server: object | undefined;
}
/**
 * Records the tool `addFeedbackTool` or `createFeedbackTool` made, so `feedbackHint` and `withFeedbackHint` use it.
 */
export declare function setRegisteredFeedbackTool(tool: RegisteredFeedbackTool, handler: object): void;
/**
 * The object `wrapMcpServerWithBugTrack` keeps on each request's isolation scope.
 */
export declare function getMcpRequest(): Record<string, unknown> | undefined;
/**
 * Whether the tool is registered and enabled on the server, so agents can call it.
 * Both MCP SDKs skip tools with `enabled: false` in `tools/list` and `tools/call`.
 * True without a server, or for one that does not keep its tools in `_registeredTools`.
 */
export declare function isFeedbackToolVisible(server: object | undefined, name: string): boolean;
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
export declare function feedbackHint(condition?: string): string;
/**
 * Builds the hint for a given tool, without checking that feedback is available.
 */
export declare function formatFeedbackHint(toolName: string, recipient?: string, condition?: string): string;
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
export declare function withFeedbackHint<T extends {
    content?: unknown[];
}>(result: T, condition?: string): T;
//# sourceMappingURL=captureFeedback.d.ts.map