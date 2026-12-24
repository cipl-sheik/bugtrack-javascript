let _bugtrack_core = require("@bugtrack/core");
const require_responseEnd = require("./utils/responseEnd.js");
const require_debug_build = require("./debug-build.js");
const require_nextNavigationErrorUtils = require("./nextNavigationErrorUtils.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
// src/common/withServerActionInstrumentation.ts
/**
* Wraps a Next.js Server Action implementation with BugTrack Error and Performance instrumentation.
*/
function withServerActionInstrumentation(...args) {
	if (typeof args[1] === "function") {
		const [serverActionName, callback] = args;
		return withServerActionInstrumentationImplementation(serverActionName, {}, callback);
	} else {
		const [serverActionName, options, callback] = args;
		return withServerActionInstrumentationImplementation(serverActionName, options, callback);
	}
}
async function withServerActionInstrumentationImplementation(serverActionName, options, callback) {
	return (0, _bugtrack_core.withIsolationScope)(async (isolationScope) => {
		const shouldRecordResponse = (0, _bugtrack_core.getClient)()?.getDataCollectionOptions().httpBodies.includes("outgoingResponse");
		let bugtrackTraceHeader;
		let baggageHeader;
		const fullHeadersObject = {};
		try {
			const awaitedHeaders = await options.headers;
			bugtrackTraceHeader = awaitedHeaders?.get("bugtrack-trace") ?? void 0;
			baggageHeader = awaitedHeaders?.get("baggage");
			awaitedHeaders?.forEach((value, key) => {
				fullHeadersObject[key] = value;
			});
		} catch {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("BugTrack wasn't able to extract the tracing headers for a server action. Will not trace this request.");
		}
		isolationScope.setTransactionName(`serverAction/${serverActionName}`);
		isolationScope.setSDKProcessingMetadata({ normalizedRequest: { headers: fullHeadersObject } });
		return ((0, _bugtrack_core.getActiveSpan)() ? (_opts, callback) => callback() : _bugtrack_core.continueTrace)({
			bugtrackTrace: bugtrackTraceHeader,
			baggage: baggageHeader
		}, async () => {
			try {
				const client = (0, _bugtrack_core.getClient)();
				const description = `serverAction/${serverActionName}`;
				return await (0, _bugtrack_core.startSpan)({
					name: client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? serverActionName : description,
					forceTransaction: true,
					attributes: {
						[_bugtrack_conventions_attributes.BUGTRACK_KIND]: "server",
						[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
						[_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description,
						[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: serverActionName,
						[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.nextjs.server_action"
					}
				}, async (span) => {
					const result = await (0, _bugtrack_core.handleCallbackErrors)(callback, (error) => {
						const authInterruptStatusCode = require_nextNavigationErrorUtils.getAuthInterruptStatusCode(error);
						if (require_nextNavigationErrorUtils.isNotFoundNavigationError(error)) span.setStatus({
							code: _bugtrack_core.SPAN_STATUS_ERROR,
							message: "not_found"
						});
						else if (authInterruptStatusCode) span.setStatus((0, _bugtrack_core.getSpanStatusFromHttpCode)(authInterruptStatusCode));
						else if (require_nextNavigationErrorUtils.isRedirectNavigationError(error)) {
							span.setStatus({ code: _bugtrack_core.SPAN_STATUS_OK });
							span.end();
						} else if (require_nextNavigationErrorUtils.isPrerenderControlFlowError(error)) {
							span.setStatus({ code: _bugtrack_core.SPAN_STATUS_OK });
							span.end();
						} else {
							span.setStatus({
								code: _bugtrack_core.SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							(0, _bugtrack_core.captureException)(error, { mechanism: {
								handled: false,
								type: "auto.function.nextjs.server_action"
							} });
						}
					});
					if (options.recordResponse !== void 0 ? options.recordResponse : shouldRecordResponse) (0, _bugtrack_core.getIsolationScope)().setExtra("server_action_result", result);
					if (options.formData) options.formData.forEach((value, key) => {
						(0, _bugtrack_core.getIsolationScope)().setExtra(`server_action_form_data.${key}`, typeof value === "string" ? value : "[non-string value]");
					});
					return result;
				});
			} finally {
				require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
			}
		});
	});
}
exports.withServerActionInstrumentation = withServerActionInstrumentation;

//# sourceMappingURL=withServerActionInstrumentation.js.map