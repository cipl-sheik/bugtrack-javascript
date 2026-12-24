import { SPAN_STATUS_ERROR, debug, getActiveSpan, getRootSpan, spanToJSON } from "@bugtrack/core";
import { DEBUG_BUILD } from "../debug-build.js";
import { WINDOW } from "../helpers.js";
import { BUGTRACK_CANCELLATION_REASON, BUGTRACK_OP } from "@bugtrack/conventions/attributes";
// src/tracing/backgroundtab.ts
/**
* Add a listener that cancels and finishes a transaction when the global
* document is hidden.
*/
function registerBackgroundTabDetection() {
	if (WINDOW.document) WINDOW.document.addEventListener("visibilitychange", () => {
		const activeSpan = getActiveSpan();
		if (!activeSpan) return;
		const rootSpan = getRootSpan(activeSpan);
		if (WINDOW.document.hidden && rootSpan) {
			const cancelledStatus = "cancelled";
			const { attributes: { [BUGTRACK_OP]: op }, status } = spanToJSON(rootSpan);
			if (DEBUG_BUILD) debug.log(`[Tracing] Transaction: ${cancelledStatus} -> since tab moved to the background, op: ${op}`);
			if (status === "ok") rootSpan.setStatus({
				code: SPAN_STATUS_ERROR,
				message: cancelledStatus
			});
			rootSpan.setAttribute(BUGTRACK_CANCELLATION_REASON, "document.hidden");
			rootSpan.end();
		}
	});
	else DEBUG_BUILD && debug.warn("[Tracing] Could not set up background tab detection due to lack of global document");
}
export { registerBackgroundTabDetection };

//# sourceMappingURL=backgroundtab.js.map