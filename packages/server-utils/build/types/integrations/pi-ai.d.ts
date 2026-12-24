import type { GenAiSpanHooks } from '../ai/core/span-hooks';
import type { GenAiCallOptions } from '../ai/core/utils';
import type { PiAiCallInfo, PiAssistantMessage } from '../ai/pi-ai/types';
/** `onSpanEnd` gets the `AssistantMessage` the request settled with, for `stream` and `complete` alike. */
export type PiAiOptions = GenAiCallOptions<PiAiCallInfo> & GenAiSpanHooks<PiAiCallInfo, PiAssistantMessage>;
/**
 * Traces model requests sent with pi-ai (`@earendil-works/pi-ai` >=0.80.0 <2), whether through `createModels()`, the
 * standalone `stream` and `complete` functions, or an API module such as
 * `@earendil-works/pi-ai/api/anthropic-messages`. This includes the model calls of Flue and pi-durable agents. Requires
 * the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 *
 * @example
 * ```javascript
 * BugTrack.init({
 *   integrations: [BugTrack.piAiIntegration({ recordInputs: true, recordOutputs: true })],
 * });
 * ```
 */
export declare const piAiIntegration: (options?: PiAiOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "PiAi";
};
//# sourceMappingURL=pi-ai.d.ts.map