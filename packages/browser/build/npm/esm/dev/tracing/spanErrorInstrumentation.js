import { SPAN_STATUS_ERROR, debug, getActiveSpan, getRootSpan } from "@bugtrack/core";
import { DEBUG_BUILD } from "../debug-build.js";
import { addGlobalErrorHandler, addGlobalUnhandledRejectionHandler } from "../instrument/globalHandlers.js";
// src/tracing/spanErrorInstrumentation.ts
/**
* Ensure that global errors automatically set the active span status.
*/
function registerSpanErrorInstrumentation() {
	addGlobalErrorHandler(setActiveRootSpanErrorStatus);
	addGlobalUnhandledRejectionHandler(setActiveRootSpanErrorStatus);
}
function setActiveRootSpanErrorStatus() {
	const activeSpan = getActiveSpan();
	const rootSpan = activeSpan && getRootSpan(activeSpan);
	if (rootSpan) {
		const message = "internal_error";
		DEBUG_BUILD && debug.log(`[Tracing] Root span: ${message} -> Global error occurred`);
		rootSpan.setStatus({
			code: SPAN_STATUS_ERROR,
			message
		});
	}
}
export { registerSpanErrorInstrumentation };

//# sourceMappingURL=spanErrorInstrumentation.js.map