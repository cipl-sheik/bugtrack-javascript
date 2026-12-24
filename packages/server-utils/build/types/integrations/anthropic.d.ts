import type { AnthropicAiOptions } from '../ai/anthropic-ai/types';
/**
 * Adds tracing for calls made with the Anthropic SDK (`@anthropic-ai/sdk` >=0.19.2 <2), including streamed messages.
 * Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const anthropicAIIntegration: (options?: AnthropicAiOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Anthropic_AI";
};
//# sourceMappingURL=anthropic.d.ts.map