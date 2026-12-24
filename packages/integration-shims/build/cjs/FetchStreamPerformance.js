let _bugtrack_core = require("@bugtrack/core");
// src/FetchStreamPerformance.ts
/**
* This is a shim for the FetchStreamPerformance integration.
* It is needed in order for the CDN bundles to continue working when users add/remove this integration
* from it, without changing their config. This is necessary for the loader mechanism.
*/
const fetchStreamPerformanceIntegrationShim = (0, _bugtrack_core.defineIntegration)(() => {
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using fetchStreamPerformanceIntegration() even though this bundle does not include tracing.");
	});
	return { name: "FetchStreamPerformance" };
});
exports.fetchStreamPerformanceIntegrationShim = fetchStreamPerformanceIntegrationShim;

//# sourceMappingURL=FetchStreamPerformance.js.map