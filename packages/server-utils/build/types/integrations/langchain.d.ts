import type { LangChainOptions } from '../ai/langchain/types';
/**
 * Adds tracing for LangChain (`@langchain/core` >=0.1.0 <2) chat models, chains and tools, and for embeddings.
 * Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const langChainIntegration: (options?: LangChainOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "LangChain";
};
//# sourceMappingURL=langchain.d.ts.map