import type { GenAiSpanResult } from './span-hooks';
/**
 * Observes a streamed AI response that is a `ReadableStream`, in place: calls `onChunk` for each chunk and
 * `onEnd` one time, when the stream ends, when it fails (with the `error` set), or when the caller stops
 * reading or cancels it. The caller sets the span status and ends the span in `onEnd`.
 *
 * The stream is patched rather than replaced because the caller is entitled to the whole `ReadableStream`
 * API, and a bare async generator (see `traceStream`) would drop `getReader`, `tee`, `pipeTo` and the rest.
 *
 * Both `for await` and `getReader()` are valid ways to drain a `ReadableStream`, and an SDK's iterator
 * polyfill can read through `getReader()`, so both are wrapped. The first path to see a chunk claims it and
 * the other stays a pass-through, which keeps a chunk from being counted twice when one path drives the
 * other.
 *
 * Returns `false` for a value that is not a stream, leaving it untouched.
 */
export declare function traceEventStream(stream: unknown, onChunk: (chunk: unknown) => void, onEnd: (result: GenAiSpanResult<never>) => void): boolean;
//# sourceMappingURL=trace-event-stream.d.ts.map