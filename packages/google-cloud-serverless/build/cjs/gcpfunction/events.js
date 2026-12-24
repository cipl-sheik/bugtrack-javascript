let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_debug_build = require("../debug-build.js");
const require_utils = require("../utils.js");
// src/gcpfunction/events.ts
/**
* Wraps an event function handler adding it error capture and tracing capabilities.
*
* @param fn Event handler
* @param options Options
* @returns Event handler
*/
function wrapEventFunction(fn, wrapOptions = {}) {
	return require_utils.proxyFunction(fn, (f) => require_utils.domainify(_wrapEventFunction(f, wrapOptions)));
}
/** */
function _wrapEventFunction(fn, wrapOptions = {}) {
	const options = {
		flushTimeout: 2e3,
		...wrapOptions
	};
	return (...eventFunctionArguments) => {
		const [data, context, callback] = eventFunctionArguments;
		const client = (0, _bugtrack_core.getClient)();
		const functionName = require_utils.getFunctionName();
		const name = client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? functionName || _bugtrack_core.SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK : context.eventType;
		return (0, _bugtrack_node.startSpanManual)({
			name,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION_GCP,
				[_bugtrack_conventions_attributes.FAAS_NAME]: functionName,
				[_bugtrack_conventions_attributes.FAAS_TRIGGER]: "event",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "component",
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.serverless.gcp_event",
				[_bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_EVENT_TYPE]: context.eventType,
				[_bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_EVENT_ID]: context.eventId,
				[_bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_RESOURCE]: context.resource,
				[_bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_TIMESTAMP]: context.timestamp
			}
		}, (span) => {
			(0, _bugtrack_node.getCurrentScope)().setContext("gcp.function.context", { ...context });
			const newCallback = require_utils.domainify((...args) => {
				if (args[0] !== null && args[0] !== void 0) (0, _bugtrack_node.captureException)(args[0], (scope) => require_utils.markEventUnhandled(scope, "auto.function.serverless.gcp_event"));
				span.end();
				(0, _bugtrack_node.flush)(options.flushTimeout).then(null, (e) => {
					require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error(e);
				}).then(() => {
					if (typeof callback === "function") callback(...args);
				});
			});
			if (fn.length > 2) return (0, _bugtrack_core.handleCallbackErrors)(() => fn(data, context, newCallback), (err) => {
				(0, _bugtrack_node.captureException)(err, (scope) => require_utils.markEventUnhandled(scope, "auto.function.serverless.gcp_event"));
			});
			return Promise.resolve().then(() => fn(data, context)).then((result) => newCallback(null, result), (err) => newCallback(err, void 0));
		});
	};
}
exports.wrapEventFunction = wrapEventFunction;

//# sourceMappingURL=events.js.map