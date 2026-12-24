import { consoleSandbox, defineIntegration } from "@bugtrack/core";
// src/FetchStreamPerformance.ts
/**
* This is a shim for the FetchStreamPerformance integration.
* It is needed in order for the CDN bundles to continue working when users add/remove this integration
* from it, without changing their config. This is necessary for the loader mechanism.
*/
const fetchStreamPerformanceIntegrationShim = defineIntegration(() => {
	consoleSandbox(() => {
		console.warn("You are using fetchStreamPerformanceIntegration() even though this bundle does not include tracing.");
	});
	return { name: "FetchStreamPerformance" };
});
export { fetchStreamPerformanceIntegrationShim };

//# sourceMappingURL=FetchStreamPerformance.js.map