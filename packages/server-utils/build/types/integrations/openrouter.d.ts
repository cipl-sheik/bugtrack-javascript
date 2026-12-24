import type { OpenRouterOptions } from '../ai/openrouter/types';
/**
 * Adds tracing for chat completions made with the OpenRouter SDK (`@openrouter/sdk` >=0.11.2 <2). Requires the BugTrack
 * runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const openRouterIntegration: (options?: OpenRouterOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "OpenRouter";
};
//# sourceMappingURL=openrouter.d.ts.map