import type { Integration, MaxRequestBodySize, Span } from '@bugtrack/core';
export type BunServerIntegrationOptions = {
    /**
     * Controls the maximum size of incoming HTTP request bodies attached to events.
     * An explicit value overrides `dataCollection.httpBodies`.
     *
     * If `dataCollection.httpBodies` excludes `'incomingRequest'`, body capture defaults to `'none'`.
     *
     * @default 'medium'
     */
    maxRequestBodySize?: MaxRequestBodySize;
    /**
     * Do not capture the request body for incoming requests where the given callback returns `true`.
     *
     * `url` is the full URL of the request, including the query string. `request` is the incoming
     * {@link Request}. The callback runs before the SDK reads the body.
     */
    ignoreRequestBody?: (url: string, request: Request) => boolean;
    /**
     * Do not capture server spans for incoming requests whose URL path makes the given callback return `true`.
     *
     * `urlPath` is the path of the request, including the query string. `request` is the incoming
     * {@link Request}. Errors thrown by the handler are still captured.
     */
    ignoreIncomingRequests?: (urlPath: string, request: Request) => boolean;
    /**
     * Whether to automatically ignore common static asset requests (favicon.ico, robots.txt, etc.)
     * when creating server spans.
     *
     * @default `true`
     */
    ignoreStaticAssets?: boolean;
    /**
     * Whether to create spans for incoming requests.
     * Errors are still captured and request data is still attached when this is `false`.
     * Defaults to the client's tracing configuration (`hasSpansEnabled`).
     */
    spans?: boolean;
    /**
     * A hook that can be used to mutate the span for incoming requests.
     * This is triggered after the span is created, before the request handler runs.
     */
    onSpanCreated?: (span: Span, request: Request) => void;
    /**
     * A hook that can be used to mutate the span one last time before it ends.
     * For a streamed response, this runs when the stream finishes.
     * It is not called when the request handler throws.
     */
    onSpanEnd?: (span: Span, request: Request, response: Response) => void;
    /**
     * Whether the integration should create [Sessions](https://docs.bugtrack.io/product/releases/health/#sessions) for
     * incoming requests to track the health and crash-free rate of your releases in BugTrack.
     *
     * For a streamed response, the session ends when the stream finishes.
     *
     * @default `true`
     */
    sessions?: boolean;
    /**
     * Number of milliseconds until sessions are flushed as a session aggregate.
     *
     * @default `60000` (60s)
     */
    sessionFlushingDelayMS?: number;
};
/**
 * Instruments `Bun.serve` to automatically create transactions and capture errors.
 *
 * Does not support instrumenting static routes.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.bunServerIntegration(),
 *   ],
 * })
 * ```
 */
export declare const bunServerIntegration: (options?: BunServerIntegrationOptions | undefined) => Integration & {
    name: string;
};
/**
 * Instruments Bun.serve by patching it's options.
 *
 * Only exported for tests.
 */
export declare function instrumentBunServe(): void;
//# sourceMappingURL=bunserver.d.ts.map