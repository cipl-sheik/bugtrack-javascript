import { BUGTRACK_LINK_TYPE } from "@bugtrack/conventions/attributes";
import { TraceFlags } from "@opentelemetry/api";
import { debug, getActiveSpan, spanIsSampled } from "@bugtrack/core";
import { DEBUG_BUILD } from "../debug-build.js";
// src/utils/traceLinks.ts
/** Storage key prefix for the span context that links consecutive method invocations */
const BUGTRACK_TRACE_LINK_KEY_PREFIX = "__BUGTRACK_TRACE_LINK__";
/**
* Gets the storage key for a specific method's trace link.
*/
function getTraceLinkKey(methodName) {
	return `${BUGTRACK_TRACE_LINK_KEY_PREFIX}${methodName}`;
}
/**
* Stores the current span context in Durable Object storage for trace linking.
* Uses the original uninstrumented storage to avoid creating spans for internal operations.
* Errors are silently ignored to prevent internal storage failures from propagating to user code.
*/
function storeSpanContext(originalStorage, methodName) {
	try {
		const activeSpan = getActiveSpan();
		if (activeSpan) {
			const spanContext = activeSpan.spanContext();
			const storedContext = {
				traceId: spanContext.traceId,
				spanId: spanContext.spanId,
				sampled: spanIsSampled(activeSpan)
			};
			originalStorage.kv.put(getTraceLinkKey(methodName), storedContext);
		}
	} catch (error) {
		DEBUG_BUILD && debug.log(`[CloudflareClient] Error storing span context for method ${methodName}`, error);
	}
}
/**
* Retrieves a stored span context from Durable Object storage.
* Errors are silently ignored to prevent internal storage failures from propagating to user code.
*/
function getStoredSpanContext(originalStorage, methodName) {
	try {
		return originalStorage.kv.get(getTraceLinkKey(methodName));
	} catch (error) {
		DEBUG_BUILD && debug.log(`[CloudflareClient] Error retrieving span context for method ${methodName}`, error);
		return;
	}
}
/**
* Builds span links from a stored span context.
*/
function buildSpanLinks(storedContext) {
	return [{
		context: {
			traceId: storedContext.traceId,
			spanId: storedContext.spanId,
			traceFlags: storedContext.sampled ? TraceFlags.SAMPLED : TraceFlags.NONE
		},
		attributes: { [BUGTRACK_LINK_TYPE]: "previous_trace" }
	}];
}
export { buildSpanLinks, getStoredSpanContext, getTraceLinkKey, storeSpanContext };

//# sourceMappingURL=traceLinks.js.map