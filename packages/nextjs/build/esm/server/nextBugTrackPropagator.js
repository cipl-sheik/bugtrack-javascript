import { defaultTextMapGetter, defaultTextMapSetter, propagation, trace } from "@opentelemetry/api";
import { BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_METHOD, HTTP_REQUEST_METHOD, HTTP_TARGET, URL_PATH, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { GLOBAL_OBJ, _INTERNAL_CACHE_ORIGIN_META_TAG_NAME, _INTERNAL_RENDER_START_META_TAG_NAME, extractTraceparentData, getRootSpan, spanToJSON, timestampInSeconds } from "@bugtrack/core";
import { _INTERNAL_getRenderStart } from "@bugtrack/core/server";
import { BugTrackPropagator } from "@bugtrack/opentelemetry";
import "../common/nextSpanAttributes.js";
import { createLiveRootSpanAdapter } from "../common/utils/liveRootSpanAdapter.js";
import { getMiddlewareSegmentForPath } from "../common/utils/middlewareSegmentName.js";
import { createTraceHandOff, extractTraceHandOff, getTraceHandOffParentSpanId, isTraceHandOffContext } from "../common/utils/traceHandOff.js";
import { isPrerenderContext, markPrerendersOnTracerProvider } from "./prerenderContext.js";
// src/server/nextBugTrackPropagator.ts
const globalWithInjectedValues = GLOBAL_OBJ;
function hasDeterministicPrerenders() {
	return (process.env._bugtrackDeterministicPrerenders || globalWithInjectedValues._bugtrackDeterministicPrerenders) === "true";
}
/**
* A `BugTrackPropagator` that does not hand out the trace meta tags of a document while Next.js
* prerenders it. Trace context baked into a prerendered shell would be replayed to every visitor the
* shell is served to, so the browser could continue a trace that never handled its request. The shell
* gets the prerender's trace in a `bugtrack-cache-origin` tag instead, which the client only links, and
* the start of the linked span in a `bugtrack-render-start` tag.
*
* Both values change with every prerender, and a platform such as Vercel bills an ISR regeneration only
* if its output changed. So the shell only gets them when the client can link the prerender, which is
* when the prerender is sampled and the `deterministicPrerenders` build option is off. Otherwise it gets
* an empty `bugtrack-cache-origin` tag, which still marks the pageload as served from a prerender.
*
* It also hands the trace of a proxy over to its render. Since 16.4.3, Next.js does that with the W3C `traceparent`
* and `tracestate` request headers only, which `BugTrackPropagator` neither injects by default nor extracts.
*
* The SDK registers it when it sets up OpenTelemetry. An app that sets up OpenTelemetry itself
* registers it in place of `BugTrackPropagator` and calls `markPrerendersOnTracerProvider` with its
* tracer provider, which this propagator relies on to recognize a prerender and the hand-off to a render.
*/
var NextBugTrackPropagator = class extends BugTrackPropagator {
	/** @inheritDoc */
	inject(ctx, carrier, setter) {
		if (!Array.isArray(carrier) && isTraceHandOffContext(ctx)) {
			this._injectTraceHandOff(ctx, carrier, setter);
			return;
		}
		if (!Array.isArray(carrier) || !isPrerenderContext(ctx)) {
			super.inject(ctx, carrier, setter);
			return;
		}
		const values = {};
		super.inject(ctx, values, defaultTextMapSetter);
		const bugtrackTrace = values["bugtrack-trace"];
		if (!bugtrackTrace) return;
		if (hasDeterministicPrerenders() || !extractTraceparentData(bugtrackTrace)?.parentSampled) setter.set(carrier, _INTERNAL_CACHE_ORIGIN_META_TAG_NAME, "");
		else {
			setter.set(carrier, _INTERNAL_CACHE_ORIGIN_META_TAG_NAME, bugtrackTrace);
			const renderStart = _INTERNAL_getRenderStart(trace.getSpan(ctx), timestampInSeconds());
			setter.set(carrier, _INTERNAL_RENDER_START_META_TAG_NAME, String(renderStart));
		}
	}
	/** @inheritDoc */
	extract(ctx, carrier, getter) {
		const handOff = extractTraceHandOff(getter.get(carrier, "traceparent"), getter.get(carrier, "tracestate"), getter.get(carrier, "bugtrack-trace"));
		return handOff ? super.extract(ctx, handOff, defaultTextMapGetter) : super.extract(ctx, carrier, getter);
	}
	/** Adds the trace context Next.js hands from a proxy to its render to the BugTrack trace headers. */
	_injectTraceHandOff(ctx, carrier, setter) {
		const span = trace.getSpan(ctx);
		if (span) nameProxyRootSpan(span);
		const headers = {};
		super.inject(ctx, headers, defaultTextMapSetter);
		const handOff = createTraceHandOff(headers["bugtrack-trace"], headers.baggage, getTraceHandOffParentSpanId(ctx));
		for (const [key, value] of Object.entries({
			...headers,
			...handOff
		})) setter.set(carrier, key, value);
	}
};
/**
* next-server hands the trace over in the middleware pass of `BaseServer.handleRequest`, before the middleware span
* starts and names its root span after the route. Named now, the dynamic sampling context the render takes over
* carries the route as well.
*/
function nameProxyRootSpan(span) {
	const rootSpan = getRootSpan(span);
	const attributes = spanToJSON(rootSpan).attributes;
	if (attributes?.["next.span_type"] !== "BaseServer.handleRequest") return;
	const method = attributes[HTTP_REQUEST_METHOD] ?? attributes[HTTP_METHOD];
	const target = attributes[URL_PATH] ?? attributes[HTTP_TARGET];
	if (typeof method !== "string") return;
	const segment = getMiddlewareSegmentForPath(method.toUpperCase(), typeof target === "string" ? target : void 0);
	createLiveRootSpanAdapter(rootSpan).setName(segment.name);
	rootSpan.setAttributes({
		[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
		[URL_TEMPLATE]: segment.route
	});
}
/**
* Makes the tracer provider the Node SDK registered mark prerenders on the OpenTelemetry context, and
* replaces the propagator it registered with one that hands out no meta tags on a marked context.
*/
function registerNextBugTrackPropagator(provider) {
	markPrerendersOnTracerProvider(provider);
	propagation.disable();
	propagation.setGlobalPropagator(new NextBugTrackPropagator());
}
export { NextBugTrackPropagator, registerNextBugTrackPropagator };

//# sourceMappingURL=nextBugTrackPropagator.js.map