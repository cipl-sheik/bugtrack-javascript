import type { MistralOptions } from '../ai/mistral/types';
/**
 * Adds tracing for calls made with the Mistral AI SDK (`@mistralai/mistralai` >=2 <5). Requires the BugTrack runtime hook
 * (`--import`) or a BugTrack bundler plugin.
 */
export declare const mistralAIIntegration: (options?: MistralOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Mistral";
};
//# sourceMappingURL=mistral.d.ts.map