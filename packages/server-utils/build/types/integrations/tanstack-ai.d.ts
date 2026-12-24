import type { TanstackAIOptions } from '../ai/tanstack-ai';
/**
 * Adds tracing for TanStack AI (`@tanstack/ai` >=1 <2): chats with their model calls and tool runs, embeddings, and
 * generations. The provider integrations (OpenAI, Anthropic, …) don't trace these model calls twice. Requires the
 * BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 *
 * @example
 * ```javascript
 * BugTrack.init({
 *   integrations: [BugTrack.tanstackAIIntegration({ recordInputs: true, recordOutputs: true })],
 * });
 * ```
 */
export declare const tanstackAIIntegration: (options?: TanstackAIOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "TanStackAI";
};
//# sourceMappingURL=tanstack-ai.d.ts.map