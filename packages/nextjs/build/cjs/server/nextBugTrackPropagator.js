let _opentelemetry_api = require("@opentelemetry/api");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_opentelemetry = require("@bugtrack/opentelemetry");
require("../common/nextSpanAttributes.js");
const require_liveRootSpanAdapter = require("../common/utils/liveRootSpanAdapter.js");
const require_middlewareSegmentName = require("../common/utils/middlewareSegmentName.js");
const require_traceHandOff = require("../common/utils/traceHandOff.js");
const require_prerenderContext = require("./prerenderContext.js");
// src/server/nextBugTrackPropagator.ts
const globalWithInjectedValues = _bugtrack_core.GLOBAL_OBJ;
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
var NextBugTrackPropagator = class extends _bugtrack_opentelemetry.BugTrackPropagator {
	/** @inheritDoc */
	inject(ctx, carrier, setter) {
		if (!Array.isArray(carrier) && require_traceHandOff.isTraceHandOffContext(ctx)) {
			this._injectTraceHandOff(ctx, carrier, setter);
			return;
		}
		if (!Array.isArray(carrier) || !require_prerenderContext.isPrerenderContext(ctx)) {
			super.inject(ctx, carrier, setter);
			return;
		}
		const values = {};
		super.inject(ctx, values, _opentelemetry_api.defaultTextMapSetter);
		const bugtrackTrace = values["bugtrack-trace"];
		if (!bugtrackTrace) return;
		if (hasDeterministicPrerenders() || !(0, _bugtrack_core.extractTraceparentData)(bugtrackTrace)?.parentSampled) setter.set(carrier, _bugtrack_core._INTERNAL_CACHE_ORIGIN_META_TAG_NAME, "");
		else {
			setter.set(carrier, _bugtrack_core._INTERNAL_CACHE_ORIGIN_META_TAG_NAME, bugtrackTrace);
			const renderStart = (0, _bugtrack_core_server._INTERNAL_getRenderStart)(_opentelemetry_api.trace.getSpan(ctx), (0, _bugtrack_core.timestampInSeconds)());
			setter.set(carrier, _bugtrack_core._INTERNAL_RENDER_START_META_TAG_NAME, String(renderStart));
		}
	}
	/** @inheritDoc */
	extract(ctx, carrier, getter) {
		const handOff = require_traceHandOff.extractTraceHandOff(getter.get(carrier, "traceparent"), getter.get(carrier, "tracestate"), getter.get(carrier, "bugtrack-trace"));
		return handOff ? super.extract(ctx, handOff, _opentelemetry_api.defaultTextMapGetter) : super.extract(ctx, carrier, getter);
	}
	/** Adds the trace context Next.js hands from a proxy to its render to the BugTrack trace headers. */
	_injectTraceHandOff(ctx, carrier, setter) {
		const span = _opentelemetry_api.trace.getSpan(ctx);
		if (span) nameProxyRootSpan(span);
		const headers = {};
		super.inject(ctx, headers, _opentelemetry_api.defaultTextMapSetter);
		const handOff = require_traceHandOff.createTraceHandOff(headers["bugtrack-trace"], headers.baggage, require_traceHandOff.getTraceHandOffParentSpanId(ctx));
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
	const rootSpan = (0, _bugtrack_core.getRootSpan)(span);
	const attributes = (0, _bugtrack_core.spanToJSON)(rootSpan).attributes;
	if (attributes?.["next.span_type"] !== "BaseServer.handleRequest") return;
	const method = attributes[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD] ?? attributes[_bugtrack_conventions_attributes.HTTP_METHOD];
	const target = attributes[_bugtrack_conventions_attributes.URL_PATH] ?? attributes[_bugtrack_conventions_attributes.HTTP_TARGET];
	if (typeof method !== "string") return;
	const segment = require_middlewareSegmentName.getMiddlewareSegmentForPath(method.toUpperCase(), typeof target === "string" ? target : void 0);
	require_liveRootSpanAdapter.createLiveRootSpanAdapter(rootSpan).setName(segment.name);
	rootSpan.setAttributes({
		[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
		[_bugtrack_conventions_attributes.URL_TEMPLATE]: segment.route
	});
}
/**
* Makes the tracer provider the Node SDK registered mark prerenders on the OpenTelemetry context, and
* replaces the propagator it registered with one that hands out no meta tags on a marked context.
*/
function registerNextBugTrackPropagator(provider) {
	require_prerenderContext.markPrerendersOnTracerProvider(provider);
	_opentelemetry_api.propagation.disable();
	_opentelemetry_api.propagation.setGlobalPropagator(new NextBugTrackPropagator());
}
exports.NextBugTrackPropagator = NextBugTrackPropagator;
exports.registerNextBugTrackPropagator = registerNextBugTrackPropagator;

//# sourceMappingURL=nextBugTrackPropagator.js.map