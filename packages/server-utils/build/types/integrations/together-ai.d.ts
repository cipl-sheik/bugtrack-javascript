/**
 * Adds tracing for chat completions and embeddings made with the `together-ai` SDK (>=0.6.0 <2). Requires the BugTrack
 * runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const togetherAIIntegration: (options?: import("../ai/openai/types").OpenAiOptions | undefined) => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=together-ai.d.ts.map