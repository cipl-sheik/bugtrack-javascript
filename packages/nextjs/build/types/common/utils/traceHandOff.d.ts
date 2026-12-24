import type { Context, Span, SpanOptions } from '@opentelemetry/api';
/**
 * Whether these are the start options of a span Next.js reads the trace context in to hand it from a proxy to its
 * render.
 *
 * @internal
 */
export declare function isTraceHandOffSpanStart(options: SpanOptions | undefined): boolean;
/**
 * Marks a span whose start options `isTraceHandOffSpanStart` recognized, together with the parent it starts in.
 *
 * @internal
 */
export declare function markTraceHandOffSpan(span: Span, parentContext: Context, options: SpanOptions | undefined): void;
/**
 * The ID of the parent a hand-off span started in.
 */
export declare function getTraceHandOffParentSpanId(ctx: Context): string | undefined;
/**
 * Whether Next.js reads the trace context to hand it from a proxy to its render. Everything else that injects trace
 * context, such as an outgoing request, runs inside a child span of these spans.
 */
export declare function isTraceHandOffContext(ctx: Context): boolean;
/**
 * Creates the W3C trace context Next.js hands from a proxy to its render. Next.js only hands over `traceparent` and
 * `tracestate`, so the `bugtrack-nextjs` entries of `tracestate` carry the dynamic sampling context of the `baggage`,
 * split into entries of at most 128 characters: `bugtrack-nextjs`, `bugtrack-nextjs-1`, and so on. They also mark the
 * `traceparent` as one the SDK created, the only kind `extractTraceHandOff` continues, and name the parent of the
 * proxy span, which is the span of any `bugtrack-trace` the proxy received.
 */
export declare function createTraceHandOff(bugtrackTrace: string | undefined, baggage: string | undefined, parentSpanId?: string): {
    traceparent: string;
    tracestate: string;
} | undefined;
/**
 * Returns the `bugtrack-trace` and `baggage` of a trace context `createTraceHandOff` created. Any other `traceparent`
 * is not continued, and a lost entry continues the trace without the dynamic sampling context.
 *
 * A `bugtrack-trace` other than the one the proxy received, e.g. of a request the proxy forwarded its headers on, wins
 * over the hand-off.
 */
export declare function extractTraceHandOff(traceparent: string | string[] | undefined, tracestate: string | string[] | undefined, incomingBugTrackTrace?: string | string[]): {
    'bugtrack-trace': string;
    baggage?: string;
} | undefined;
//# sourceMappingURL=traceHandOff.d.ts.map