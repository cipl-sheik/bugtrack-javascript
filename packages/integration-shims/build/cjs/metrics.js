let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("./debug-build.js");
// src/metrics.ts
/**
* This is a shim for the metrics namespace.
* It is needed in order for the CDN bundles to continue working when users add/remove metrics
* from it, without changing their config. This is necessary for the loader mechanism.
*/
function metricShim(_name, _value, _options) {
	require_debug_build.DEBUG_BUILD && (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using BugTrack.metrics.* even though this bundle does not include metrics.");
	});
}
const metricsShim = {
	count: metricShim,
	gauge: metricShim,
	distribution: metricShim
};
exports.metricsShim = metricsShim;

//# sourceMappingURL=metrics.js.map