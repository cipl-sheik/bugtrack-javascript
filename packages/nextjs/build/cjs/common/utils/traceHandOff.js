let _opentelemetry_api = require("@opentelemetry/api");
let _bugtrack_core = require("@bugtrack/core");
const require_nextSpanAttributes = require("../nextSpanAttributes.js");
// src/common/utils/traceHandOff.ts
const TRACESTATE_KEY = "bugtrack-nextjs";
const MAX_ENTRIES = 9;
const MAX_ENTRY_VALUE_LENGTH = 128 - `${TRACESTATE_KEY}-8=`.length;
const HAND_OFF_SPAN_TYPES = ["BaseServer.handleRequest", "Next.request"];
const handOffSpans = /* @__PURE__ */ new WeakMap();
/**
* Whether these are the start options of a span Next.js reads the trace context in to hand it from a proxy to its
* render.
*
* @internal
*/
function isTraceHandOffSpanStart(options) {
	const spanType = options?.attributes?.[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE];
	return typeof spanType === "string" && HAND_OFF_SPAN_TYPES.includes(spanType);
}
/**
* Marks a span whose start options `isTraceHandOffSpanStart` recognized, together with the parent it starts in.
*
* @internal
*/
function markTraceHandOffSpan(span, parentContext, options) {
	const parent = options?.root ? void 0 : _opentelemetry_api.trace.getSpanContext(parentContext);
	handOffSpans.set(span, parent && (0, _opentelemetry_api.isSpanContextValid)(parent) ? parent.spanId : void 0);
}
/**
* The ID of the parent a hand-off span started in.
*/
function getTraceHandOffParentSpanId(ctx) {
	const span = _opentelemetry_api.trace.getSpan(ctx);
	return span && handOffSpans.get(span);
}
/**
* Whether Next.js reads the trace context to hand it from a proxy to its render. Everything else that injects trace
* context, such as an outgoing request, runs inside a child span of these spans.
*/
function isTraceHandOffContext(ctx) {
	const span = _opentelemetry_api.trace.getSpan(ctx);
	return !!span && handOffSpans.has(span);
}
/**
* Creates the W3C trace context Next.js hands from a proxy to its render. Next.js only hands over `traceparent` and
* `tracestate`, so the `bugtrack-nextjs` entries of `tracestate` carry the dynamic sampling context of the `baggage`,
* split into entries of at most 128 characters: `bugtrack-nextjs`, `bugtrack-nextjs-1`, and so on. They also mark the
* `traceparent` as one the SDK created, the only kind `extractTraceHandOff` continues, and name the parent of the
* proxy span, which is the span of any `bugtrack-trace` the proxy received.
*/
function createTraceHandOff(bugtrackTrace, baggage, parentSpanId) {
	const traceData = (0, _bugtrack_core.extractTraceparentData)(bugtrackTrace);
	if (!traceData?.traceId || !traceData.parentSpanId) return;
	const traceparent = (0, _bugtrack_core.generateTraceparentHeader)(traceData.traceId, traceData.parentSpanId, traceData.parentSampled);
	const { trace_id: _traceId, ...dsc } = (0, _bugtrack_core.baggageHeaderToDynamicSamplingContext)(baggage) ?? {};
	const header = `span_id:${traceData.parentSpanId}${parentSpanId ? `;parent:${parentSpanId}` : ""}`;
	return {
		traceparent,
		tracestate: (splitIntoEntries([header, ...Object.entries(dsc).map(([key, value]) => `${encodeURIComponent(key)}:${encodeURIComponent(value)}`)].join(";")) ?? [`chunks:1;${header}`]).map((chunk, index) => `${getEntryKey(index)}=${chunk}`).join(",")
	};
}
function splitIntoEntries(pairs) {
	const count = Math.ceil((9 + pairs.length) / MAX_ENTRY_VALUE_LENGTH);
	if (count > MAX_ENTRIES) return;
	const value = `chunks:${count};${pairs}`;
	return Array.from({ length: count }, (_, index) => value.slice(index * MAX_ENTRY_VALUE_LENGTH, (index + 1) * MAX_ENTRY_VALUE_LENGTH));
}
function getEntryKey(index) {
	return index ? `${TRACESTATE_KEY}-${index}` : TRACESTATE_KEY;
}
/**
* Returns the `bugtrack-trace` and `baggage` of a trace context `createTraceHandOff` created. Any other `traceparent`
* is not continued, and a lost entry continues the trace without the dynamic sampling context.
*
* A `bugtrack-trace` other than the one the proxy received, e.g. of a request the proxy forwarded its headers on, wins
* over the hand-off.
*/
function extractTraceHandOff(traceparent, tracestate, incomingBugTrackTrace) {
	const traceparentValue = Array.isArray(traceparent) ? traceparent[0] : traceparent;
	const tracestateValue = Array.isArray(tracestate) ? tracestate.join(",") : tracestate;
	const bugtrackTrace = traceparentValue && (0, _bugtrack_core.bugtrackTraceFromTraceparent)(traceparentValue);
	const traceData = (0, _bugtrack_core.extractTraceparentData)(bugtrackTrace);
	if (!bugtrackTrace || !traceData?.traceId || !tracestateValue) return;
	const entries = /* @__PURE__ */ new Map();
	for (const member of tracestateValue.split(",")) {
		const separatorIndex = member.indexOf("=");
		if (separatorIndex > 0) entries.set(member.slice(0, separatorIndex).trim(), member.slice(separatorIndex + 1).trim());
	}
	const header = entries.get(TRACESTATE_KEY)?.match(/^chunks:(\d);span_id:([0-9a-f]{16})(?:;parent:([0-9a-f]{16}))?(?:;|$)/);
	if (!header || header[2] !== traceData.parentSpanId) return;
	const incomingSpanId = (0, _bugtrack_core.extractTraceparentData)(Array.isArray(incomingBugTrackTrace) ? incomingBugTrackTrace[0] : incomingBugTrackTrace)?.parentSpanId;
	if (incomingSpanId && incomingSpanId !== header[3] && incomingSpanId !== header[2]) return;
	const chunks = [];
	for (let index = 0; index < Number(header[1]); index++) {
		const chunk = entries.get(getEntryKey(index));
		if (chunk === void 0) return { "bugtrack-trace": bugtrackTrace };
		chunks.push(chunk);
	}
	const values = {};
	try {
		for (const pair of chunks.join("").split(";")) {
			const separatorIndex = pair.indexOf(":");
			if (separatorIndex > 0) values[decodeURIComponent(pair.slice(0, separatorIndex))] = decodeURIComponent(pair.slice(separatorIndex + 1));
		}
	} catch {
		return;
	}
	const { chunks: _chunks, span_id: _spanId, parent: _parent, ...dsc } = values;
	const baggage = Object.keys(dsc).length ? (0, _bugtrack_core.dynamicSamplingContextToBugTrackBaggageHeader)({
		trace_id: traceData.traceId,
		...dsc
	}) : void 0;
	return baggage ? {
		"bugtrack-trace": bugtrackTrace,
		baggage
	} : { "bugtrack-trace": bugtrackTrace };
}
exports.createTraceHandOff = createTraceHandOff;
exports.extractTraceHandOff = extractTraceHandOff;
exports.getTraceHandOffParentSpanId = getTraceHandOffParentSpanId;
exports.isTraceHandOffContext = isTraceHandOffContext;
exports.isTraceHandOffSpanStart = isTraceHandOffSpanStart;
exports.markTraceHandOffSpan = markTraceHandOffSpan;

//# sourceMappingURL=traceHandOff.js.map