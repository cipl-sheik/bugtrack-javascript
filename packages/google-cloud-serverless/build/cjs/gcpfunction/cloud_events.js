let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_debug_build = require("../debug-build.js");
const require_utils = require("../utils.js");
// src/gcpfunction/cloud_events.ts
/**
* Wraps an event function handler adding it error capture and tracing capabilities.
*
* @param fn Event handler
* @param options Options
* @returns Event handler
*/
function wrapCloudEventFunction(fn, wrapOptions = {}) {
	return require_utils.proxyFunction(fn, (f) => require_utils.domainify(_wrapCloudEventFunction(f, wrapOptions)));
}
function _wrapCloudEventFunction(fn, wrapOptions = {}) {
	const options = {
		flushTimeout: 2e3,
		...wrapOptions
	};
	return (context, callback) => {
		const client = (0, _bugtrack_core.getClient)();
		const functionName = require_utils.getFunctionName();
		const name = client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? functionName || _bugtrack_core.SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK : context.type || "<unknown>";
		return (0, _bugtrack_node.startSpanManual)({
			name,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION_GCP,
				[_bugtrack_conventions_attributes.FAAS_NAME]: functionName,
				[_bugtrack_conventions_attributes.FAAS_TRIGGER]: "cloud_event",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "component",
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.serverless.gcp_cloud_event",
				[_bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_TYPE]: context.type,
				[_bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_ID]: context.id,
				[_bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_SOURCE]: context.source,
				[_bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_SPECVERSION]: context.specversion,
				[_bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_TIME]: context.time
			}
		}, (span) => {
			(0, _bugtrack_node.getCurrentScope)().setContext("gcp.function.context", { ...context });
			const newCallback = require_utils.domainify((...args) => {
				if (args[0] !== null && args[0] !== void 0) (0, _bugtrack_node.captureException)(args[0], (scope) => require_utils.markEventUnhandled(scope, "auto.function.serverless.gcp_cloud_event"));
				span.end();
				(0, _bugtrack_node.flush)(options.flushTimeout).then(null, (e) => {
					require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error(e);
				}).then(() => {
					if (typeof callback === "function") callback(...args);
				});
			});
			if (fn.length > 1) return (0, _bugtrack_core.handleCallbackErrors)(() => fn(context, newCallback), (err) => {
				(0, _bugtrack_node.captureException)(err, (scope) => require_utils.markEventUnhandled(scope, "auto.function.serverless.gcp_cloud_event"));
			});
			return Promise.resolve().then(() => fn(context)).then((result) => newCallback(null, result), (err) => newCallback(err, void 0));
		});
	};
}
exports.wrapCloudEventFunction = wrapCloudEventFunction;

//# sourceMappingURL=cloud_events.js.map