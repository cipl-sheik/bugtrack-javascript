import type { OpenAiOptions } from '../ai/openai/types';
/**
 * Adds tracing for calls made with the OpenAI SDK (`openai` >=4 <8), including chat completions, responses and
 * embeddings. Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const openAIIntegration: (options?: OpenAiOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "OpenAI";
};
//# sourceMappingURL=openai.d.ts.map