let _opentelemetry_api = require("@opentelemetry/api");
require("../common/nextSpanAttributes.js");
const require_traceHandOff = require("../common/utils/traceHandOff.js");
// src/server/prerenderContext.ts
const APP_RENDER_BODY_SPAN_TYPE = "AppRender.getBodyResult";
const PRERENDER_ROUTE_SPAN_NAME_PREFIX = "prerender route";
const PRERENDER_CONTEXT_KEY = (0, _opentelemetry_api.createContextKey)("bugtrack.nextjs.prerender");
const prerenderSpans = /* @__PURE__ */ new WeakSet();
/**
* Whether these are the start arguments of the span Next.js wraps a prerender in. Next.js computes the
* `bugtrack-trace` and `baggage` meta tags of a document inside that span, and a prerender produces a
* shell that is cached and served to later visitors. A render for a request, including the resume of
* a prerendered shell, computes the tags outside of it.
*
* @internal
*/
function isPrerenderSpanStart(name, options) {
	const attributes = options?.attributes;
	const spanName = attributes?.["next.span_name"] ?? name;
	return attributes?.["next.span_type"] === APP_RENDER_BODY_SPAN_TYPE && typeof spanName === "string" && spanName.startsWith(PRERENDER_ROUTE_SPAN_NAME_PREFIX);
}
/**
* Whether the context belongs to a prerender started through a tracer of a marked provider.
*
* @internal
*/
function isPrerenderContext(ctx) {
	if (ctx.getValue(PRERENDER_CONTEXT_KEY) === true) return true;
	const span = _opentelemetry_api.trace.getSpan(ctx);
	return !!span && prerenderSpans.has(span);
}
/**
* Marks a prerender on the OpenTelemetry context rather than on the span. The context is inherited by
* everything that runs inside the prerender, and it exists even when the request is not sampled, in
* which case the prerender span is non-recording and carries no attributes to recognize it by.
*/
function wrapTracer(tracer) {
	return {
		startSpan: (name, options, ctx) => {
			const span = tracer.startSpan(name, options, ctx);
			if (isPrerenderSpanStart(name, options)) prerenderSpans.add(span);
			if (require_traceHandOff.isTraceHandOffSpanStart(options)) require_traceHandOff.markTraceHandOffSpan(span, ctx ?? _opentelemetry_api.context.active(), options);
			return span;
		},
		startActiveSpan: (name, ...args) => {
			const startActiveSpan = tracer.startActiveSpan.bind(tracer);
			const options = typeof args[0] === "function" ? void 0 : args[0];
			if (require_traceHandOff.isTraceHandOffSpanStart(options)) {
				const parentContext = args.length === 3 ? args[1] : _opentelemetry_api.context.active();
				const callback = args[args.length - 1];
				args[args.length - 1] = (span) => {
					require_traceHandOff.markTraceHandOffSpan(span, parentContext, options);
					return callback(span);
				};
			}
			if (!isPrerenderSpanStart(name, options)) return startActiveSpan(name, ...args);
			const explicitContext = args.length === 3 ? args[1] : void 0;
			if (explicitContext) return startActiveSpan(name, args[0], explicitContext.setValue(PRERENDER_CONTEXT_KEY, true), args[2]);
			return _opentelemetry_api.context.with(_opentelemetry_api.context.active().setValue(PRERENDER_CONTEXT_KEY, true), () => startActiveSpan(name, ...args));
		}
	};
}
const markedProviders = /* @__PURE__ */ new WeakSet();
/**
* Makes a tracer provider mark prerenders of Next.js on the OpenTelemetry context, and the spans Next.js hands the
* trace of a proxy over to its render in, by wrapping the tracers it hands out. `NextBugTrackPropagator` relies on the
* marks. The SDK calls this for the provider it
* registers; an app that sets up OpenTelemetry itself calls it with its own provider. Safe to call
* repeatedly with the same provider, which the per-request `init` on Cloudflare does.
*/
function markPrerendersOnTracerProvider(provider) {
	if (markedProviders.has(provider)) return;
	markedProviders.add(provider);
	const wrappedTracers = /* @__PURE__ */ new WeakMap();
	const getTracer = provider.getTracer.bind(provider);
	provider.getTracer = (...args) => {
		const tracer = getTracer(...args);
		let wrapped = wrappedTracers.get(tracer);
		if (!wrapped) {
			wrapped = wrapTracer(tracer);
			wrappedTracers.set(tracer, wrapped);
		}
		return wrapped;
	};
}
/**
* The tracer provider behind the global OpenTelemetry API, which is a proxy around the registered one.
*
* @internal
*/
function getGlobalTracerProvider() {
	const provider = _opentelemetry_api.trace.getTracerProvider();
	return "getDelegate" in provider ? provider.getDelegate() : provider;
}
exports.getGlobalTracerProvider = getGlobalTracerProvider;
exports.isPrerenderContext = isPrerenderContext;
exports.isPrerenderSpanStart = isPrerenderSpanStart;
exports.markPrerendersOnTracerProvider = markPrerendersOnTracerProvider;

//# sourceMappingURL=prerenderContext.js.map