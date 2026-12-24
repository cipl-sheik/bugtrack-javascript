import type { GoogleGenAIOptions } from '../ai/google-genai/types';
/**
 * Adds tracing for calls made with the Google Gen AI SDK (`@google/genai` >=0.10.0 <4), including chats, streaming
 * and embeddings. Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const googleGenAIIntegration: (options?: GoogleGenAIOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Google_GenAI";
};
//# sourceMappingURL=google-genai.d.ts.map