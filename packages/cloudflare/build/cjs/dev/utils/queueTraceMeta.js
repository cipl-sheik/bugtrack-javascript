let _bugtrack_core = require("@bugtrack/core");
// src/utils/queueTraceMeta.ts
const BUGTRACK_QUEUE_TRACE_KEY = "__bugtrack_queue_trace__";
function isQueueTraceCarrier(body) {
	if (typeof body !== "object" || body === null || Array.isArray(body)) return false;
	const prototype = Object.getPrototypeOf(body);
	return prototype === Object.prototype || prototype === null;
}
function addQueueTraceContext(body, bugtrackTrace) {
	if (!isQueueTraceCarrier(body) || !bugtrackTrace || Object.prototype.hasOwnProperty.call(body, BUGTRACK_QUEUE_TRACE_KEY)) return body;
	return {
		...body,
		[BUGTRACK_QUEUE_TRACE_KEY]: bugtrackTrace
	};
}
function extractQueueTraceContext(body) {
	if (!isQueueTraceCarrier(body)) return;
	if (!Object.prototype.hasOwnProperty.call(body, BUGTRACK_QUEUE_TRACE_KEY)) return;
	const bugtrackTrace = body[BUGTRACK_QUEUE_TRACE_KEY];
	Reflect.deleteProperty(body, BUGTRACK_QUEUE_TRACE_KEY);
	if (typeof bugtrackTrace !== "string") return;
	const traceparentData = (0, _bugtrack_core.extractTraceparentData)(bugtrackTrace);
	if (!traceparentData?.traceId || !traceparentData.parentSpanId) return;
	return {
		traceId: traceparentData.traceId,
		spanId: traceparentData.parentSpanId,
		sampled: traceparentData.parentSampled
	};
}
exports.addQueueTraceContext = addQueueTraceContext;
exports.extractQueueTraceContext = extractQueueTraceContext;

//# sourceMappingURL=queueTraceMeta.js.map