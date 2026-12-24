import { SPAN_STATUS_ERROR, handleCallbackErrors } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
import { captureException, getActiveSpan, getRootSpan, spanToJSON, startSpan } from "@bugtrack/node";
import { isRedirect } from "./utils.js";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, HTTP_ROUTE, HTTP_TARGET, URL_PATH } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { setHttpServerSpanRouteAttribute } from "@bugtrack/server-utils";
// src/server/withServerActionInstrumentation.ts
/**
* Wraps a server action (functions that use the 'use server' directive)
* function body with BugTrack Error and Performance instrumentation.
*/
async function withServerActionInstrumentation(serverActionName, callback) {
	const activeSpan = getActiveSpan();
	if (activeSpan) {
		const spanData = spanToJSON(getRootSpan(activeSpan)).attributes;
		const requestPath = spanData?.[URL_PATH] ?? spanData?.[HTTP_TARGET];
		if (spanData && !spanData[HTTP_ROUTE] && requestPath === "/_server") setHttpServerSpanRouteAttribute(serverActionName);
	}
	try {
		return await startSpan({
			name: serverActionName,
			attributes: {
				[BUGTRACK_OP]: FUNCTION,
				[CODE_FUNCTION_NAME]: serverActionName,
				[BUGTRACK_ORIGIN]: "auto.function.solidstart",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "component"
			}
		}, async (span) => {
			return await handleCallbackErrors(callback, (error) => {
				if (!isRedirect(error)) {
					span.setStatus({
						code: SPAN_STATUS_ERROR,
						message: "internal_error"
					});
					captureException(error, { mechanism: {
						handled: false,
						type: "auto.function.solidstart"
					} });
				}
			});
		});
	} finally {
		await flushIfServerless();
	}
}
export { withServerActionInstrumentation };

//# sourceMappingURL=withServerActionInstrumentation.js.map