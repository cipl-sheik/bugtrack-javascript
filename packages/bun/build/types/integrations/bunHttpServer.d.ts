import * as http from 'node:http';
import type { Integration, Span } from '@bugtrack/core';
import type { HttpIncomingMessage, HttpServerResponse } from '@bugtrack/core/server';
interface BunHttpServerOptions {
    /**
     * Whether to create `http.server` spans for incoming requests.
     *
     * Set this to `false` when another layer already emits incoming-request spans
     * (e.g. Next.js running on Bun, which creates its own OpenTelemetry spans).
     * The integration then only isolates each request and resets its trace, without
     * creating duplicate transactions.
     *
     * @default true
     */
    spans?: boolean;
    /**
     * Whether the integration should create [Sessions](https://docs.bugtrack.io/product/releases/health/#sessions) for incoming requests.
     *
     * @default true
     */
    sessions?: boolean;
    /**
     * Number of milliseconds until sessions are flushed as a session aggregate.
     *
     * @default 60000
     */
    sessionFlushingDelayMS?: number;
    /**
     * Do not capture the request body for incoming HTTP requests to URLs where the given callback returns `true`.
     *
     * The `request` parameter is the incoming `node:http` `IncomingMessage`. The `RequestOptions` part of the type is
     * deprecated and will be removed in v12. Its fields that `IncomingMessage` does not have (such as `path` or
     * `hostname`) are always `undefined`.
     */
    ignoreRequestBody?: (url: string, request: http.RequestOptions & HttpIncomingMessage) => boolean;
    /**
     * Controls the maximum size of incoming HTTP request bodies attached to events.
     *
     * @default 'medium'
     */
    maxRequestBodySize?: 'none' | 'small' | 'medium' | 'always';
    /**
     * Do not capture spans for incoming HTTP requests to URLs where the given callback returns `true`.
     *
     * The `urlPath` param consists of the URL path and query string (if any) of the incoming request.
     */
    ignoreIncomingRequests?: (urlPath: string, request: HttpIncomingMessage) => boolean;
    /**
     * Whether to automatically ignore common static asset requests like favicon.ico, robots.txt, etc.
     *
     * @default true
     */
    ignoreStaticAssets?: boolean;
    /**
     * A hook that can be used to mutate the span for incoming requests.
     * This is triggered after the span is created, but before it is recorded.
     */
    onSpanCreated?: (span: Span, request: HttpIncomingMessage, response: HttpServerResponse) => void;
    /**
     * A hook that can be used to mutate the span one last time when the response is finished.
     */
    onSpanEnd?: (span: Span, request: HttpIncomingMessage, response: HttpServerResponse) => void;
}
/**
 * Traces incoming requests to `node:http` servers running on Bun (for example Next.js with `bun --bun`) and keeps
 * each request in its own trace. For `Bun.serve`, use {@link bunServerIntegration}.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.bunHttpServerIntegration(),
 *   ],
 * })
 * ```
 */
export declare const bunHttpServerIntegration: (options?: BunHttpServerOptions | undefined) => Integration & {
    name: "BunHttpServer";
};
/**
 * Patches `http.Server.prototype.emit` so each server's incoming requests are isolated using the
 * same core instrumentation the Node SDK uses.
 *
 * Only exported for tests.
 */
export declare function instrumentBunHttpServer(options?: BunHttpServerOptions): void;
export {};
//# sourceMappingURL=bunHttpServer.d.ts.map