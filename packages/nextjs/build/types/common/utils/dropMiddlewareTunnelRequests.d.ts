import type { Client, ClientOptions, RawAttributes } from '@bugtrack/core';
import { type Span } from '@bugtrack/core';
/**
 * Drops spans for tunnel requests from middleware, fetch instrumentation, or BaseServer.handleRequest.
 * This catches:
 * 1. Requests to the local tunnel route (before rewrite) via middleware or BaseServer.handleRequest
 * 2. Requests to BugTrack ingest (after rewrite) via fetch spans
 */
export declare function dropMiddlewareTunnelRequests(span: Span, attrs: RawAttributes<Record<string, unknown>> | undefined, client?: Client | undefined): void;
/**
 * Checks if a span's HTTP target matches the tunnel route.
 */
export declare function isTunnelRouteSpan(spanAttributes: Record<string, unknown>, client?: Client | undefined): boolean;
/**
 * Returns `ignoreSpans` entries for the spans of incoming requests to the tunnel the client serves. Call it after
 * `init`, which sets up the served tunnel.
 *
 * Span streaming checks `ignoreSpans` at span start, before `dropMiddlewareTunnelRequests` runs. Next.js sets only
 * `http.target` then, which the `url.path` filters of the managed tunnel don't read. The entries match only Next.js
 * request spans, so other spans with the same path are kept.
 */
export declare function getTunnelRouteIgnoreSpans(client: Client | undefined): NonNullable<ClientOptions['ignoreSpans']>;
//# sourceMappingURL=dropMiddlewareTunnelRequests.d.ts.map