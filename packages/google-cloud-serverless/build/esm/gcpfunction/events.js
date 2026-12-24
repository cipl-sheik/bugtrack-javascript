import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, FAAS_NAME, FAAS_TRIGGER, GCP_FUNCTION_CONTEXT_EVENT_ID, GCP_FUNCTION_CONTEXT_EVENT_TYPE, GCP_FUNCTION_CONTEXT_RESOURCE, GCP_FUNCTION_CONTEXT_TIMESTAMP } from "@bugtrack/conventions/attributes";
import { FUNCTION_GCP } from "@bugtrack/conventions/op";
import { SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK, debug, getClient, handleCallbackErrors, hasSpanStreamingEnabled } from "@bugtrack/core";
import { captureException, flush, getCurrentScope as getCurrentScope$1, startSpanManual } from "@bugtrack/node";
import { DEBUG_BUILD } from "../debug-build.js";
import { domainify, getFunctionName, markEventUnhandled, proxyFunction } from "../utils.js";
// src/gcpfunction/events.ts
/**
* Wraps an event function handler adding it error capture and tracing capabilities.
*
* @param fn Event handler
* @param options Options
* @returns Event handler
*/
function wrapEventFunction(fn, wrapOptions = {}) {
	return proxyFunction(fn, (f) => domainify(_wrapEventFunction(f, wrapOptions)));
}
/** */
function _wrapEventFunction(fn, wrapOptions = {}) {
	const options = {
		flushTimeout: 2e3,
		...wrapOptions
	};
	return (...eventFunctionArguments) => {
		const [data, context, callback] = eventFunctionArguments;
		const client = getClient();
		const functionName = getFunctionName();
		const name = client && hasSpanStreamingEnabled(client) ? functionName || SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK : context.eventType;
		return startSpanManual({
			name,
			attributes: {
				[BUGTRACK_OP]: FUNCTION_GCP,
				[FAAS_NAME]: functionName,
				[FAAS_TRIGGER]: "event",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "component",
				[BUGTRACK_ORIGIN]: "auto.function.serverless.gcp_event",
				[GCP_FUNCTION_CONTEXT_EVENT_TYPE]: context.eventType,
				[GCP_FUNCTION_CONTEXT_EVENT_ID]: context.eventId,
				[GCP_FUNCTION_CONTEXT_RESOURCE]: context.resource,
				[GCP_FUNCTION_CONTEXT_TIMESTAMP]: context.timestamp
			}
		}, (span) => {
			getCurrentScope$1().setContext("gcp.function.context", { ...context });
			const newCallback = domainify((...args) => {
				if (args[0] !== null && args[0] !== void 0) captureException(args[0], (scope) => markEventUnhandled(scope, "auto.function.serverless.gcp_event"));
				span.end();
				flush(options.flushTimeout).then(null, (e) => {
					DEBUG_BUILD && debug.error(e);
				}).then(() => {
					if (typeof callback === "function") callback(...args);
				});
			});
			if (fn.length > 2) return handleCallbackErrors(() => fn(data, context, newCallback), (err) => {
				captureException(err, (scope) => markEventUnhandled(scope, "auto.function.serverless.gcp_event"));
			});
			return Promise.resolve().then(() => fn(data, context)).then((result) => newCallback(null, result), (err) => newCallback(err, void 0));
		});
	};
}
export { wrapEventFunction };

//# sourceMappingURL=events.js.map