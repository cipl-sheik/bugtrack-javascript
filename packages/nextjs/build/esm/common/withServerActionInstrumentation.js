import { SPAN_STATUS_ERROR, SPAN_STATUS_OK, captureException, continueTrace, debug, getActiveSpan, getClient, getIsolationScope, getSpanStatusFromHttpCode, handleCallbackErrors, hasSpanStreamingEnabled, startSpan, withIsolationScope } from "@bugtrack/core";
import { flushSafelyWithTimeout, waitUntil } from "./utils/responseEnd.js";
import { DEBUG_BUILD } from "./debug-build.js";
import { getAuthInterruptStatusCode, isNotFoundNavigationError, isPrerenderControlFlowError, isRedirectNavigationError } from "./nextNavigationErrorUtils.js";
import { BUGTRACK_DESCRIPTION, BUGTRACK_KIND, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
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
	return withIsolationScope(async (isolationScope) => {
		const shouldRecordResponse = getClient()?.getDataCollectionOptions().httpBodies.includes("outgoingResponse");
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
			DEBUG_BUILD && debug.warn("BugTrack wasn't able to extract the tracing headers for a server action. Will not trace this request.");
		}
		isolationScope.setTransactionName(`serverAction/${serverActionName}`);
		isolationScope.setSDKProcessingMetadata({ normalizedRequest: { headers: fullHeadersObject } });
		return (getActiveSpan() ? (_opts, callback) => callback() : continueTrace)({
			bugtrackTrace: bugtrackTraceHeader,
			baggage: baggageHeader
		}, async () => {
			try {
				const client = getClient();
				const description = `serverAction/${serverActionName}`;
				return await startSpan({
					name: client && hasSpanStreamingEnabled(client) ? serverActionName : description,
					forceTransaction: true,
					attributes: {
						[BUGTRACK_KIND]: "server",
						[BUGTRACK_OP]: FUNCTION,
						[BUGTRACK_DESCRIPTION]: description,
						[CODE_FUNCTION_NAME]: serverActionName,
						[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
						[BUGTRACK_ORIGIN]: "auto.function.nextjs.server_action"
					}
				}, async (span) => {
					const result = await handleCallbackErrors(callback, (error) => {
						const authInterruptStatusCode = getAuthInterruptStatusCode(error);
						if (isNotFoundNavigationError(error)) span.setStatus({
							code: SPAN_STATUS_ERROR,
							message: "not_found"
						});
						else if (authInterruptStatusCode) span.setStatus(getSpanStatusFromHttpCode(authInterruptStatusCode));
						else if (isRedirectNavigationError(error)) {
							span.setStatus({ code: SPAN_STATUS_OK });
							span.end();
						} else if (isPrerenderControlFlowError(error)) {
							span.setStatus({ code: SPAN_STATUS_OK });
							span.end();
						} else {
							span.setStatus({
								code: SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							captureException(error, { mechanism: {
								handled: false,
								type: "auto.function.nextjs.server_action"
							} });
						}
					});
					if (options.recordResponse !== void 0 ? options.recordResponse : shouldRecordResponse) getIsolationScope().setExtra("server_action_result", result);
					if (options.formData) options.formData.forEach((value, key) => {
						getIsolationScope().setExtra(`server_action_form_data.${key}`, typeof value === "string" ? value : "[non-string value]");
					});
					return result;
				});
			} finally {
				waitUntil(flushSafelyWithTimeout());
			}
		});
	});
}
export { withServerActionInstrumentation };

//# sourceMappingURL=withServerActionInstrumentation.js.map