let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_debug_build = require("../debug-build.js");
const require_utils = require("../utils.js");
// src/gcpfunction/http.ts
/**
* Wraps an HTTP function handler adding it error capture and tracing capabilities.
*
* @param fn HTTP Handler
* @param options Options
* @returns HTTP handler
*/
function wrapHttpFunction(fn, wrapOptions = {}) {
	const wrap = (f) => require_utils.domainify(_wrapHttpFunction(f, wrapOptions));
	let overrides;
	const emulatorFunc = fn.__emulator_func;
	if (emulatorFunc) overrides = { __emulator_func: require_utils.proxyFunction(emulatorFunc, wrap) };
	return require_utils.proxyFunction(fn, wrap, overrides);
}
/** */
function _wrapHttpFunction(fn, options) {
	const flushTimeout = options.flushTimeout || 2e3;
	return (req, res) => {
		const reqMethod = (req.method || "").toUpperCase();
		const reqUrl = (0, _bugtrack_core.stripUrlQueryAndFragment)(req.originalUrl || req.url || "");
		const bugtrackTrace = req.headers && (0, _bugtrack_core.isString)(req.headers["bugtrack-trace"]) ? req.headers["bugtrack-trace"] : void 0;
		const baggage = req.headers?.baggage;
		return (0, _bugtrack_node.continueTrace)({
			bugtrackTrace,
			baggage
		}, () => {
			const normalizedRequest = (0, _bugtrack_core.httpRequestToRequestData)(req);
			(0, _bugtrack_node.getCurrentScope)().setSDKProcessingMetadata({ normalizedRequest });
			const functionName = require_utils.getFunctionName();
			const client = (0, _bugtrack_core.getClient)();
			const hasSpanStreaming = client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
			const name = hasSpanStreaming ? functionName || _bugtrack_core.SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK : `${reqMethod} ${reqUrl}`;
			return (0, _bugtrack_node.startSpanManual)({
				name,
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION_GCP,
					[_bugtrack_conventions_attributes.FAAS_NAME]: functionName,
					[_bugtrack_conventions_attributes.FAAS_TRIGGER]: "http",
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: hasSpanStreaming ? "component" : "route",
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.serverless.gcp_http",
					[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: reqMethod || void 0,
					[_bugtrack_conventions_attributes.URL_PATH]: reqUrl || void 0
				}
			}, (span) => {
				const _end = res.end;
				res.end = function(chunk, encoding, cb) {
					(0, _bugtrack_core.setHttpStatus)(span, res.statusCode);
					span.end();
					(0, _bugtrack_node.flush)(flushTimeout).then(null, (e) => {
						require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error(e);
					}).then(() => {
						_end.call(this, chunk, encoding, cb);
					});
				};
				return (0, _bugtrack_core.handleCallbackErrors)(() => fn(req, res), (err) => {
					(0, _bugtrack_node.captureException)(err, (scope) => require_utils.markEventUnhandled(scope, "auto.function.serverless.gcp_http"));
				});
			});
		});
	};
}
exports.wrapHttpFunction = wrapHttpFunction;

//# sourceMappingURL=http.js.map