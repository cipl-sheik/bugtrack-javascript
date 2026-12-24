import type { SerializedTraceData } from '@bugtrack/core';
import type { H3Event } from 'h3';
import type { NuxtRenderHTMLContext } from 'nuxt/app';
/** Global flag set by the generated runtime-flags module to the Nitro preset of the server build. */
export declare const NUXT_NITRO_PRESET_FLAG = "__BUGTRACK_NUXT_NITRO_PRESET__";
/**
 * Records when a request started. Nitro calls `render:html` only after the whole render, so the render start has to be
 * taken earlier. The `request` hook also fires for the requests of the prerenderer, and a background revalidation of a
 * cached route sees the context of the request that started it.
 */
export declare function recordRequestStart(event: H3Event): void;
/**
 * Adds the BugTrack meta tags to a rendered page. A page that other visitors get too has a
 * `bugtrack-cache-origin` tag instead of `bugtrack-trace` and `baggage`, so that no visitor continues the
 * trace of the render.
 */
export declare function addBugTrackPageMetaTags(head: NuxtRenderHTMLContext['head'], event: H3Event, traceData?: SerializedTraceData): void;
//# sourceMappingURL=pageMetaTags.d.ts.map