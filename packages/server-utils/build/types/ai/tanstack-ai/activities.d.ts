import type { Span } from '@bugtrack/core';
import type { GenAiSpanResult } from '../core/span-hooks';
import type { TanstackAIOptions } from './index';
import type { TanstackAICallInfo } from './types';
/** The activities that we trace. The media activities and `summarize()` are `generate_content` spans. */
export type TanstackAIActivity = 'embed' | 'decide' | 'summarize' | 'image' | 'speech' | 'transcription' | 'audio';
/**
 * Starts the span of an activity call, such as `embed()`, `decide()` or `generateImage()`. `call` is the
 * options object of the call. The span covers the whole call, and the channel makes it active, so the
 * provider integrations skip the request that the adapter sends. Returns the span and the function that
 * ends it.
 */
export declare function startTanstackAIActivitySpan(options: TanstackAIOptions, activity: TanstackAIActivity, call: TanstackAICallInfo): [Span, (result: GenAiSpanResult<unknown>) => void];
/** Whether a `summarize()` call reads `summarizeStream` of its adapter, in place of calling `runSummarize`. */
export declare function isNativeSummarizeStream(call: TanstackAICallInfo): boolean;
/**
 * Returns a copy of a `summarize({ stream: true })` call whose adapter makes `span` active while
 * `summarizeStream` runs, so the provider integrations skip its request. `onResult` gets the result chunk
 * of the stream. `end` runs when the stream fails or ends.
 */
export declare function wrapSummarizeStreamCall(call: TanstackAICallInfo, span: Span, onResult: (result: unknown) => void, end: (error?: unknown) => void): TanstackAICallInfo;
//# sourceMappingURL=activities.d.ts.map