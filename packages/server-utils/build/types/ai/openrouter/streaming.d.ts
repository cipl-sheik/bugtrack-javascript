import type { Span } from '@bugtrack/core';
import type { GenAiSpanResult } from '../core/span-hooks';
/**
 * Instruments a streamed chat completion in place: records the response as the stream is read and ends `span`
 * when it finishes. OpenRouter reports an error that happens mid-stream as a chunk with an `error`, not as a
 * failed read, so that chunk fails the span too.
 *
 * Returns `false` for a value that is not a stream, leaving it untouched.
 */
export declare function instrumentChatStream(stream: unknown, span: Span, recordOutputs: boolean, abortSignal: AbortSignal | undefined, onEnd: (result: GenAiSpanResult<unknown>) => void): boolean;
//# sourceMappingURL=streaming.d.ts.map