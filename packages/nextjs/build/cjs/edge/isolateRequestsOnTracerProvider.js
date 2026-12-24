let _opentelemetry_api = require("@opentelemetry/api");
let _bugtrack_core = require("@bugtrack/core");
const require_nextSpanAttributes = require("../common/nextSpanAttributes.js");
const require_forkIsolationScopeForRootSpan = require("../common/utils/forkIsolationScopeForRootSpan.js");
// src/edge/isolateRequestsOnTracerProvider.ts
const REQUEST_ISOLATED_CONTEXT_KEY = (0, _opentelemetry_api.createContextKey)("bugtrack.nextjs.request_isolated");
/**
* Whether the tracer wrapper already forked the isolation scope for the request the active context belongs to.
*/
function isRequestIsolated() {
	return _opentelemetry_api.context.active().getValue(REQUEST_ISOLATED_CONTEXT_KEY) === true;
}
function isRequestRootSpanStart(options) {
	const spanType = options?.attributes?.[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE];
	return typeof spanType === "string" && require_forkIsolationScopeForRootSpan.REQUEST_ROOT_SPAN_TYPES.has(spanType);
}
function wrapTracer(tracer) {
	const startActiveSpan = tracer.startActiveSpan.bind(tracer);
	return {
		startSpan: (name, options, ctx) => tracer.startSpan(name, options, ctx),
		startActiveSpan: (name, ...args) => {
			if (!isRequestRootSpanStart(typeof args[0] === "function" ? void 0 : args[0]) || isRequestIsolated()) return startActiveSpan(name, ...args);
			return (0, _bugtrack_core.withIsolationScope)(() => _opentelemetry_api.context.with(_opentelemetry_api.context.active().setValue(REQUEST_ISOLATED_CONTEXT_KEY, true), () => startActiveSpan(name, ...args)));
		}
	};
}
const isolatingProviders = /* @__PURE__ */ new WeakSet();
/**
* Makes a tracer provider run the spans Next.js starts per request in an isolation scope of their own.
*
* The `spanStart` hook forks the isolation scope too, but it does not run for every request: no span is recorded
* while tracing is disabled, and an ignored span does not emit it. Next.js starts these spans through the tracer
* for every request either way.
*/
function isolateRequestsOnTracerProvider(provider) {
	if (isolatingProviders.has(provider)) return;
	isolatingProviders.add(provider);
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
exports.isRequestIsolated = isRequestIsolated;
exports.isolateRequestsOnTracerProvider = isolateRequestsOnTracerProvider;

//# sourceMappingURL=isolateRequestsOnTracerProvider.js.map