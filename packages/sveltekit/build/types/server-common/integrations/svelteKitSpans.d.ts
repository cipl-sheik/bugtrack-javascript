import type { SpanJSON, StreamedSpanJSON } from '@bugtrack/core';
/**
 * A small integration that preprocesses spans so that SvelteKit-generated spans
 * (via Kit's tracing feature since 2.31.0) get the correct BugTrack attributes
 * and data.
 */
export declare const svelteKitSpansIntegration: () => import("@bugtrack/core").Integration & {
    name: "SvelteKitSpansEnhancement";
};
/**
 * Adds bugtrack-specific attributes and data to a span emitted by SvelteKit's native tracing (since 2.31.0)
 * @exported for testing
 */
export declare function _enhanceKitSpan(span: SpanJSON): void;
/**
 * Streaming-mode counterpart of {@link _enhanceKitSpan} operating on {@link StreamedSpanJSON}.
 * @exported for testing
 */
export declare function _enhanceKitSpanStreamed(span: StreamedSpanJSON): void;
//# sourceMappingURL=svelteKitSpans.d.ts.map