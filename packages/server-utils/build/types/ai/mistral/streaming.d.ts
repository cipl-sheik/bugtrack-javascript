import type { Span } from '@bugtrack/core';
import type { GenAiSpanResult } from '../core/span-hooks';
/**
 * Instrument a Mistral event stream in place: accumulate response attributes as it is drained and
 * end `span` when it finishes.
 *
 * Returns `false` for a value that is not a stream, leaving it untouched.
 */
export declare function instrumentEventStream(stream: unknown, span: Span, recordOutputs: boolean, abortSignal?: AbortSignal, beforeSpanEnd?: (result: GenAiSpanResult<never>) => void): boolean;
//# sourceMappingURL=streaming.d.ts.map