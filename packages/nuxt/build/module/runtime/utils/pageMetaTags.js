import { GLOBAL_OBJ, debug, timestampInSeconds } from "@bugtrack/core";
import { _INTERNAL_getCacheOriginMetaTags, _INTERNAL_getRootSpanBugTrackTrace } from "@bugtrack/core/server";
import { addBugTrackTracingMetaTags, getEventRequestInfo } from "../utils.js";
// src/runtime/utils/pageMetaTags.ts
/** Global flag set by the generated runtime-flags module to the Nitro preset of the server build. */
const NUXT_NITRO_PRESET_FLAG = "__BUGTRACK_NUXT_NITRO_PRESET__";
const PLATFORM_ISR_PRESETS = /* @__PURE__ */ new Set([
	"vercel",
	"netlify",
	"netlify-legacy",
	"netlify-builder"
]);
/**
* Records when a request started. Nitro calls `render:html` only after the whole render, so the render start has to be
* taken earlier. The `request` hook also fires for the requests of the prerenderer, and a background revalidation of a
* cached route sees the context of the request that started it.
*/
function recordRequestStart(event) {
	event.context._bugtrackRequestStart = timestampInSeconds();
}
/**
* Adds the BugTrack meta tags to a rendered page. A page that other visitors get too has a
* `bugtrack-cache-origin` tag instead of `bugtrack-trace` and `baggage`, so that no visitor continues the
* trace of the render.
*/
function addBugTrackPageMetaTags(head, event, traceData) {
	const isPrerender = isPrerenderRequest(event);
	if (!isPrerender && !isCachedRoute(event)) {
		addBugTrackTracingMetaTags(head, traceData);
		return;
	}
	debug.log(`Adding the BugTrack cache origin meta tag to the reused page ${getEventRequestInfo(event).path}.`);
	const renderTrace = isPrerender ? void 0 : traceData?.["bugtrack-trace"] ?? _INTERNAL_getRootSpanBugTrackTrace();
	const requestStart = event.context?._bugtrackRequestStart ?? timestampInSeconds();
	head.push(_INTERNAL_getCacheOriginMetaTags(renderTrace, requestStart));
}
function isPrerenderRequest(event) {
	return !!event.headers?.has?.("x-nitro-prerender");
}
function isCachedRoute(event) {
	const context = event.context;
	const routeRules = context?._nitro?.routeRules ?? context?.routeRules;
	return !!routeRules?.cache || !!routeRules?.isr && hasPlatformIsr();
}
function hasPlatformIsr() {
	const preset = GLOBAL_OBJ[NUXT_NITRO_PRESET_FLAG];
	return typeof preset === "string" && PLATFORM_ISR_PRESETS.has(preset);
}
export { NUXT_NITRO_PRESET_FLAG, addBugTrackPageMetaTags, recordRequestStart };
