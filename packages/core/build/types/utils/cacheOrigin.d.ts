import type { Span } from '../types/span';
import type { StartSpanOptions } from '../types/startSpanOptions';
/**
 * Replaces `bugtrack-trace` and `baggage` in a cached or prerendered page, so that no visitor continues the
 * trace of the render.
 *
 * - No tag: the server rendered the page for this request, or rendered no content (a client-side shell)
 * - Empty `content`: there is no trace of the render to link, for example for a page prerendered in the build
 * - A `bugtrack-trace` value: the client links the render
 */
export declare const _INTERNAL_CACHE_ORIGIN_META_TAG_NAME = "bugtrack-cache-origin";
/**
 * Holds the start of the render of a cached or prerendered page, as UNIX time in whole seconds. The server writes it
 * next to `bugtrack-cache-origin`, except for an unsampled render. The client turns it into `page.server_rendering.age`.
 */
export declare const _INTERNAL_RENDER_START_META_TAG_NAME = "bugtrack-render-start";
/**
 * Returns the `bugtrack-cache-origin` meta tag and the `bugtrack-render-start` meta tag for the request that rendered the
 * page. Without `renderTrace`, the `bugtrack-cache-origin` tag is empty. `requestStart` is in seconds.
 *
 * An unsampled `renderTrace` gets only the empty `bugtrack-cache-origin` tag. The client cannot link it, and values
 * that change with every render make a platform such as Vercel bill a regeneration with unchanged content as a write.
 */
export declare function _INTERNAL_getCacheOriginMetaTags(renderTrace: string | undefined, requestStart: number): string;
/**
 * Returns the `bugtrack-trace` of the request's root span, which a cached page links as its render. Unlike
 * `getTraceData()`, it ignores an active child span, such as SvelteKit's `sveltekit.resolve`.
 */
export declare function _INTERNAL_getRootSpanBugTrackTrace(): string | undefined;
/**
 * Returns the start of a render as UNIX time in whole seconds: the start of `span` if it records, because the
 * `cache_origin` link points to it, else `startWithoutSpan` (in seconds), for example in the build or in an unsampled
 * request. The age needs no more precision, and whole seconds make the server clock harder to fingerprint.
 */
export declare function _INTERNAL_getRenderStart(span: Span | undefined, startWithoutSpan: number): number;
/**
 * Sets `page.server_rendering.type` on a pageload whose document has a `bugtrack-cache-origin` tag, even an
 * empty one. Links the render if the tag holds the `bugtrack-trace` of a sampled render, and sets
 * `page.server_rendering.age` if the document has a `bugtrack-render-start` tag. Pass `undefined` as
 * `serverRenderingType` while the type is not known.
 *
 * Call it before the span starts, so `tracesSampler` and `ignoreSpans` see the attribute.
 */
export declare function _INTERNAL_withCacheOrigin(spanOptions: StartSpanOptions, serverRenderingType: 'static' | 'partially_static' | undefined): StartSpanOptions;
//# sourceMappingURL=cacheOrigin.d.ts.map