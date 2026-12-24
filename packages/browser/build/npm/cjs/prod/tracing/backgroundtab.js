let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
const require_helpers = require("../helpers.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
// src/tracing/backgroundtab.ts
/**
* Add a listener that cancels and finishes a transaction when the global
* document is hidden.
*/
function registerBackgroundTabDetection() {
	if (require_helpers.WINDOW.document) require_helpers.WINDOW.document.addEventListener("visibilitychange", () => {
		const activeSpan = (0, _bugtrack_core.getActiveSpan)();
		if (!activeSpan) return;
		const rootSpan = (0, _bugtrack_core.getRootSpan)(activeSpan);
		if (require_helpers.WINDOW.document.hidden && rootSpan) {
			const cancelledStatus = "cancelled";
			const { attributes: { [_bugtrack_conventions_attributes.BUGTRACK_OP]: op }, status } = (0, _bugtrack_core.spanToJSON)(rootSpan);
			if (require_debug_build.DEBUG_BUILD) _bugtrack_core.debug.log(`[Tracing] Transaction: ${cancelledStatus} -> since tab moved to the background, op: ${op}`);
			if (status === "ok") rootSpan.setStatus({
				code: _bugtrack_core.SPAN_STATUS_ERROR,
				message: cancelledStatus
			});
			rootSpan.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_CANCELLATION_REASON, "document.hidden");
			rootSpan.end();
		}
	});
	else require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("[Tracing] Could not set up background tab detection due to lack of global document");
}
exports.registerBackgroundTabDetection = registerBackgroundTabDetection;

//# sourceMappingURL=backgroundtab.js.map