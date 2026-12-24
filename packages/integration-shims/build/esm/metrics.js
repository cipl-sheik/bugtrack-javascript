import { consoleSandbox } from "@bugtrack/core";
import { DEBUG_BUILD } from "./debug-build.js";
// src/metrics.ts
/**
* This is a shim for the metrics namespace.
* It is needed in order for the CDN bundles to continue working when users add/remove metrics
* from it, without changing their config. This is necessary for the loader mechanism.
*/
function metricShim(_name, _value, _options) {
	DEBUG_BUILD && consoleSandbox(() => {
		console.warn("You are using BugTrack.metrics.* even though this bundle does not include metrics.");
	});
}
const metricsShim = {
	count: metricShim,
	gauge: metricShim,
	distribution: metricShim
};
export { metricsShim };

//# sourceMappingURL=metrics.js.map