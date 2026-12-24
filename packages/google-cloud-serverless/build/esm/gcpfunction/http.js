import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, FAAS_NAME, FAAS_TRIGGER, HTTP_REQUEST_METHOD, URL_PATH } from "@bugtrack/conventions/attributes";
import { FUNCTION_GCP } from "@bugtrack/conventions/op";
import { SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK, debug, getClient, handleCallbackErrors, hasSpanStreamingEnabled, httpRequestToRequestData, isString, setHttpStatus, stripUrlQueryAndFragment } from "@bugtrack/core";
import { captureException, continueTrace, flush, getCurrentScope as getCurrentScope$1, startSpanManual } from "@bugtrack/node";
import { DEBUG_BUILD } from "../debug-build.js";
import { domainify, getFunctionName, markEventUnhandled, proxyFunction } from "../utils.js";
// src/gcpfunction/http.ts
/**
* Wraps an HTTP function handler adding it error capture and tracing capabilities.
*
* @param fn HTTP Handler
* @param options Options
* @returns HTTP handler
*/
function wrapHttpFunction(fn, wrapOptions = {}) {
	const wrap = (f) => domainify(_wrapHttpFunction(f, wrapOptions));
	let overrides;
	const emulatorFunc = fn.__emulator_func;
	if (emulatorFunc) overrides = { __emulator_func: proxyFunction(emulatorFunc, wrap) };
	return proxyFunction(fn, wrap, overrides);
}
/** */
function _wrapHttpFunction(fn, options) {
	const flushTimeout = options.flushTimeout || 2e3;
	return (req, res) => {
		const reqMethod = (req.method || "").toUpperCase();
		const reqUrl = stripUrlQueryAndFragment(req.originalUrl || req.url || "");
		const bugtrackTrace = req.headers && isString(req.headers["bugtrack-trace"]) ? req.headers["bugtrack-trace"] : void 0;
		const baggage = req.headers?.baggage;
		return continueTrace({
			bugtrackTrace,
			baggage
		}, () => {
			const normalizedRequest = httpRequestToRequestData(req);
			getCurrentScope$1().setSDKProcessingMetadata({ normalizedRequest });
			const functionName = getFunctionName();
			const client = getClient();
			const hasSpanStreaming = client && hasSpanStreamingEnabled(client);
			const name = hasSpanStreaming ? functionName || SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK : `${reqMethod} ${reqUrl}`;
			return startSpanManual({
				name,
				attributes: {
					[BUGTRACK_OP]: FUNCTION_GCP,
					[FAAS_NAME]: functionName,
					[FAAS_TRIGGER]: "http",
					[BUGTRACK_SEGMENT_NAME_SOURCE]: hasSpanStreaming ? "component" : "route",
					[BUGTRACK_ORIGIN]: "auto.function.serverless.gcp_http",
					[HTTP_REQUEST_METHOD]: reqMethod || void 0,
					[URL_PATH]: reqUrl || void 0
				}
			}, (span) => {
				const _end = res.end;
				res.end = function(chunk, encoding, cb) {
					setHttpStatus(span, res.statusCode);
					span.end();
					flush(flushTimeout).then(null, (e) => {
						DEBUG_BUILD && debug.error(e);
					}).then(() => {
						_end.call(this, chunk, encoding, cb);
					});
				};
				return handleCallbackErrors(() => fn(req, res), (err) => {
					captureException(err, (scope) => markEventUnhandled(scope, "auto.function.serverless.gcp_http"));
				});
			});
		});
	};
}
export { wrapHttpFunction };

//# sourceMappingURL=http.js.map