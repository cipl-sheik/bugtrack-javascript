let _bugtrack_core = require("@bugtrack/core");
let solid_js = require("solid-js");
// src/solid2/server/tracePropagation.ts
const INTEGRATION_NAME = "SolidServerTracePropagation";
/**
* Continues the server's trace in the browser, so pageloads link to the request that rendered them. Works with
* Solid's observe and dev builds; on production builds, `init` handles this itself.
*/
const solidServerTracePropagationIntegration = (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			solid_js.OBSERVE?.server.trace?.provide(() => {
				const span = (0, _bugtrack_core.getActiveSpan)();
				if (!span) return;
				const { traceId, spanId } = span.spanContext();
				const traceData = (0, _bugtrack_core.getTraceData)();
				const entries = {};
				if (traceData["bugtrack-trace"]) entries["bugtrack-trace"] = traceData["bugtrack-trace"];
				if (traceData.baggage) entries.baggage = traceData.baggage;
				return {
					traceId,
					spanId,
					sampled: (0, _bugtrack_core.spanIsSampled)(span),
					entries
				};
			});
		}
	};
});
exports.solidServerTracePropagationIntegration = solidServerTracePropagationIntegration;

//# sourceMappingURL=tracePropagation.js.map