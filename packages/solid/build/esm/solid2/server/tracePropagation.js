import { defineIntegration, getActiveSpan, getTraceData, spanIsSampled } from "@bugtrack/core";
import { OBSERVE } from "solid-js";
// src/solid2/server/tracePropagation.ts
const INTEGRATION_NAME = "SolidServerTracePropagation";
/**
* Continues the server's trace in the browser, so pageloads link to the request that rendered them. Works with
* Solid's observe and dev builds; on production builds, `init` handles this itself.
*/
const solidServerTracePropagationIntegration = defineIntegration(() => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			OBSERVE?.server.trace?.provide(() => {
				const span = getActiveSpan();
				if (!span) return;
				const { traceId, spanId } = span.spanContext();
				const traceData = getTraceData();
				const entries = {};
				if (traceData["bugtrack-trace"]) entries["bugtrack-trace"] = traceData["bugtrack-trace"];
				if (traceData.baggage) entries.baggage = traceData.baggage;
				return {
					traceId,
					spanId,
					sampled: spanIsSampled(span),
					entries
				};
			});
		}
	};
});
export { solidServerTracePropagationIntegration };

//# sourceMappingURL=tracePropagation.js.map