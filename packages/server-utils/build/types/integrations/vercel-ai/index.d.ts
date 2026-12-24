import { type VercelAiChannelOptions } from './vercel-ai-dc-subscriber';
/** Options for the Vercel AI integration. */
export type VercelAiOptions = VercelAiChannelOptions;
/**
 * Adds tracing for the Vercel AI SDK (`ai` >=4 <8). Versions before 7 require the BugTrack runtime hook (`--import`) or a
 * BugTrack bundler plugin.
 */
export declare const vercelAIIntegration: (options?: VercelAiChannelOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "VercelAI";
};
//# sourceMappingURL=index.d.ts.map