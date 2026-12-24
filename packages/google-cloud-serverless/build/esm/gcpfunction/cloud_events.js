import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, FAAS_NAME, FAAS_TRIGGER, GCP_FUNCTION_CONTEXT_ID, GCP_FUNCTION_CONTEXT_SOURCE, GCP_FUNCTION_CONTEXT_SPECVERSION, GCP_FUNCTION_CONTEXT_TIME, GCP_FUNCTION_CONTEXT_TYPE } from "@bugtrack/conventions/attributes";
import { FUNCTION_GCP } from "@bugtrack/conventions/op";
import { SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK, debug, getClient, handleCallbackErrors, hasSpanStreamingEnabled } from "@bugtrack/core";
import { captureException, flush, getCurrentScope as getCurrentScope$1, startSpanManual } from "@bugtrack/node";
import { DEBUG_BUILD } from "../debug-build.js";
import { domainify, getFunctionName, markEventUnhandled, proxyFunction } from "../utils.js";
// src/gcpfunction/cloud_events.ts
/**
* Wraps an event function handler adding it error capture and tracing capabilities.
*
* @param fn Event handler
* @param options Options
* @returns Event handler
*/
function wrapCloudEventFunction(fn, wrapOptions = {}) {
	return proxyFunction(fn, (f) => domainify(_wrapCloudEventFunction(f, wrapOptions)));
}
function _wrapCloudEventFunction(fn, wrapOptions = {}) {
	const options = {
		flushTimeout: 2e3,
		...wrapOptions
	};
	return (context, callback) => {
		const client = getClient();
		const functionName = getFunctionName();
		const name = client && hasSpanStreamingEnabled(client) ? functionName || SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK : context.type || "<unknown>";
		return startSpanManual({
			name,
			attributes: {
				[BUGTRACK_OP]: FUNCTION_GCP,
				[FAAS_NAME]: functionName,
				[FAAS_TRIGGER]: "cloud_event",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "component",
				[BUGTRACK_ORIGIN]: "auto.function.serverless.gcp_cloud_event",
				[GCP_FUNCTION_CONTEXT_TYPE]: context.type,
				[GCP_FUNCTION_CONTEXT_ID]: context.id,
				[GCP_FUNCTION_CONTEXT_SOURCE]: context.source,
				[GCP_FUNCTION_CONTEXT_SPECVERSION]: context.specversion,
				[GCP_FUNCTION_CONTEXT_TIME]: context.time
			}
		}, (span) => {
			getCurrentScope$1().setContext("gcp.function.context", { ...context });
			const newCallback = domainify((...args) => {
				if (args[0] !== null && args[0] !== void 0) captureException(args[0], (scope) => markEventUnhandled(scope, "auto.function.serverless.gcp_cloud_event"));
				span.end();
				flush(options.flushTimeout).then(null, (e) => {
					DEBUG_BUILD && debug.error(e);
				}).then(() => {
					if (typeof callback === "function") callback(...args);
				});
			});
			if (fn.length > 1) return handleCallbackErrors(() => fn(context, newCallback), (err) => {
				captureException(err, (scope) => markEventUnhandled(scope, "auto.function.serverless.gcp_cloud_event"));
			});
			return Promise.resolve().then(() => fn(context)).then((result) => newCallback(null, result), (err) => newCallback(err, void 0));
		});
	};
}
export { wrapCloudEventFunction };

//# sourceMappingURL=cloud_events.js.map