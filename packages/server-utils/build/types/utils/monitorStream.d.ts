/**
 * Monitor the source without reading ahead or treating cancellation as a source failure.
 *
 * `onDone` runs once, while the returned stream is still open: before it closes, before it errors,
 * or when the consumer cancels it. A runtime can end the request when the response body closes
 * (Cloudflare Workers then reject `waitUntil`), so work that `onDone` starts must begin first.
 */
export declare function monitorStream(stream: ReadableStream<Uint8Array>, onDone: () => void, onError: (error: unknown) => void): ReadableStream<Uint8Array>;
/**
 * Calls `onDone` when the response is done: at once, or when a streamed body finishes.
 * Returns the response to send.
 */
export declare function onResponseDone<R extends Response | undefined>(response: R, isStreaming: boolean, onDone: () => void, onStreamError: (error: unknown) => void): R;
//# sourceMappingURL=monitorStream.d.ts.map