import type { Client, Span } from '@bugtrack/core';
export interface TraceMetaTagValues {
    bugtrackTrace: string;
    baggage: string | undefined;
}
/**
 * Reads the `bugtrack-trace` and `baggage` meta tags of the document. The server only writes them for
 * a render that happened for this request (see `nextBugTrackPropagator.ts`), so whichever tag is
 * present may be continued. The last one wins: a document stitched from a shell and a resumed part
 * carries the resumed part's tag last.
 */
export declare function readTraceMetaTags(): TraceMetaTagValues | undefined;
/** An entry of the `Server-Timing` header of the document, which a self-hosted server sends the trace in. */
export declare function getServerTimingEntry(name: string): PerformanceServerTiming | undefined;
/**
 * Whether the response carried the trace in a `Server-Timing` header. The generic browser tracing
 * integration continues it when it starts the pageload, so there is nothing to wait for.
 */
export declare function hasServerTimingTraceContext(): boolean;
/**
 * Whether the pageload should hold its start for a `bugtrack-trace` meta tag: one can still arrive, and
 * nothing else already carries the trace. With a `Server-Timing` header the pageload continues the
 * trace at once, and a tag can only still settle how the server rendered the page.
 */
export declare function canWaitForTraceMetaTag(): boolean;
export interface TraceMetaTagWait {
    /** Stops waiting and reports that no tag will be used, unless the wait already settled. */
    giveUp(): void;
}
/**
 * Waits for a `bugtrack-trace` meta tag to show up while the document is still streaming. The resumed
 * part of a Cache Components page arrives after the SDK started whenever the dynamic hole takes
 * longer than loading the SDK, which is the common case.
 *
 * Calls `onTag` once with the tag, or `onGiveUp` once when the document finished parsing without
 * one, `timeoutMs` passed, or `giveUp()` was called, whichever comes first. Settles with `onGiveUp`
 * right away when no tag can arrive anymore.
 */
export declare function waitForTraceMetaTag(onTag: (values: TraceMetaTagValues) => void, onGiveUp: () => void, timeoutMs?: number): TraceMetaTagWait;
/**
 * Adds a span link to the span described by a `bugtrack-trace` value. Used when the tag arrives after
 * the pageload span exists, which can only link the server request, not continue it.
 */
export declare function addTraceMetaTagLink(span: Span, { bugtrackTrace }: TraceMetaTagValues): void;
/**
 * Watches for a `bugtrack-trace` meta tag that arrives after the pageload span started, which can no
 * longer be continued. It still settles how the server rendered a document with a
 * `bugtrack-cache-origin` tag, and links the server request unless a `Server-Timing` header already
 * connected the pageload to it. Stops watching when the span ends: a dynamic part that outlasts the
 * pageload leaves the type unset.
 */
export declare function observeLateTraceMetaTag(client: Client, span: Span): void;
/**
 * How the server rendered a document with a `bugtrack-cache-origin` tag. With trace meta tags of this
 * request, only the shell was reused. Unset while a resumed part can still bring those tags.
 */
export declare function getServerRenderingType(traceMetaTags: TraceMetaTagValues | undefined): 'static' | 'partially_static' | undefined;
//# sourceMappingURL=traceMetaTags.d.ts.map