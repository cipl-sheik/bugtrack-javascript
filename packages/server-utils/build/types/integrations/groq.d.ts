export declare const GROQ_INTEGRATION_NAME: 'Groq';
/**
 * Adds tracing for chat completions and embeddings made with the Groq SDK (`groq-sdk` >=0.3.0 <2). Requires the BugTrack
 * runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const groqIntegration: (options?: import("../ai/openai/types").OpenAiOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Groq";
};
//# sourceMappingURL=groq.d.ts.map