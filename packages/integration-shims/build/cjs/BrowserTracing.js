let _bugtrack_core = require("@bugtrack/core");
// src/BrowserTracing.ts
/**
* This is a shim for the BrowserTracing integration.
* It is needed in order for the CDN bundles to continue working when users add/remove tracing
* from it, without changing their config. This is necessary for the loader mechanism.
*/
const browserTracingIntegrationShim = (0, _bugtrack_core.defineIntegration)((_options) => {
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using browserTracingIntegration() even though this bundle does not include tracing.");
	});
	return { name: "BrowserTracing" };
});
exports.browserTracingIntegrationShim = browserTracingIntegrationShim;

//# sourceMappingURL=BrowserTracing.js.map