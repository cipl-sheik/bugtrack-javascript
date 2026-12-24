import type { GenAiSpanResult } from './span-hooks';
/**
 * Yields the chunks of a streamed AI response unchanged and calls `onChunk` for each of them. `onEnd` runs
 * one time: when the stream ends, when it fails (with the `error` set), or when the caller stops reading it.
 * The caller sets the span status and ends the span in `onEnd`.
 */
export declare function traceStream<T>(stream: AsyncIterable<T>, onChunk: (chunk: T) => void, onEnd: (result: GenAiSpanResult<never>) => void): AsyncGenerator<T, void, unknown>;
//# sourceMappingURL=trace-stream.d.ts.map