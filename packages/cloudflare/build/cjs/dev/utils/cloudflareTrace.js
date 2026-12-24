let _bugtrack_core = require("@bugtrack/core");
// src/utils/cloudflareTrace.ts
const TRACE_ID_REGEXP = /^(?!0{32})[0-9a-f]{32}$/;
const SPAN_ID_REGEXP = /^(?!0{16})[0-9a-f]{16}$/;
/**
* Sets the propagation context of the current scope to the Cloudflare trace of the invocation, so
* errors, logs and spans get the trace id of the spans that Cloudflare exports.
*
* Only runs when BugTrack tracing is not set up (no `tracesSampleRate` or `tracesSampler`), so a trace
* has one source: either the SDK or Cloudflare, never a mix of both.
*
* Does nothing when the current scope already continues a trace, for example an incoming BugTrack
* trace, when Cloudflare does not trace the invocation, or when the runtime does not expose
* `Span.spanContext()`.
*/
function continueCloudflareTrace(context) {
	if ((0, _bugtrack_core.hasSpansEnabled)() || (0, _bugtrack_core.isContinuingTrace)((0, _bugtrack_core.getCurrentScope)().getPropagationContext())) return;
	let spanContext;
	try {
		const span = context?.tracing?.getActiveSpan?.();
		spanContext = span?.isTraced ? span.spanContext?.() : void 0;
	} catch {
		return;
	}
	if (!spanContext || !TRACE_ID_REGEXP.test(spanContext.traceId) || !SPAN_ID_REGEXP.test(spanContext.spanId)) return;
	(0, _bugtrack_core.getCurrentScope)().setPropagationContext({
		traceId: spanContext.traceId,
		parentSpanId: spanContext.spanId,
		sampleRand: (0, _bugtrack_core._INTERNAL_safeMathRandom)()
	});
}
exports.continueCloudflareTrace = continueCloudflareTrace;

//# sourceMappingURL=cloudflareTrace.js.map