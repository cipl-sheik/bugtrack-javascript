import { context, createContextKey } from "@opentelemetry/api";
import { withIsolationScope } from "@bugtrack/core";
import { ATTR_NEXT_SPAN_TYPE } from "../common/nextSpanAttributes.js";
import { REQUEST_ROOT_SPAN_TYPES } from "../common/utils/forkIsolationScopeForRootSpan.js";
// src/edge/isolateRequestsOnTracerProvider.ts
const REQUEST_ISOLATED_CONTEXT_KEY = createContextKey("bugtrack.nextjs.request_isolated");
/**
* Whether the tracer wrapper already forked the isolation scope for the request the active context belongs to.
*/
function isRequestIsolated() {
	return context.active().getValue(REQUEST_ISOLATED_CONTEXT_KEY) === true;
}
function isRequestRootSpanStart(options) {
	const spanType = options?.attributes?.[ATTR_NEXT_SPAN_TYPE];
	return typeof spanType === "string" && REQUEST_ROOT_SPAN_TYPES.has(spanType);
}
function wrapTracer(tracer) {
	const startActiveSpan = tracer.startActiveSpan.bind(tracer);
	return {
		startSpan: (name, options, ctx) => tracer.startSpan(name, options, ctx),
		startActiveSpan: (name, ...args) => {
			if (!isRequestRootSpanStart(typeof args[0] === "function" ? void 0 : args[0]) || isRequestIsolated()) return startActiveSpan(name, ...args);
			return withIsolationScope(() => context.with(context.active().setValue(REQUEST_ISOLATED_CONTEXT_KEY, true), () => startActiveSpan(name, ...args)));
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
export { isRequestIsolated, isolateRequestsOnTracerProvider };

//# sourceMappingURL=isolateRequestsOnTracerProvider.js.map