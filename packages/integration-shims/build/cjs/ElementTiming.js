let _bugtrack_core = require("@bugtrack/core");
// src/ElementTiming.ts
/**
* This is a shim for the ElementTiming integration.
* It is needed in order for the CDN bundles to continue working when users add/remove metrics
* from it, without changing their config. This is necessary for the loader mechanism.
*/
const elementTimingIntegrationShim = (0, _bugtrack_core.defineIntegration)(() => {
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using elementTimingIntegration() even though this bundle does not include element timing.");
	});
	return { name: "ElementTiming" };
});
exports.elementTimingIntegrationShim = elementTimingIntegrationShim;

//# sourceMappingURL=ElementTiming.js.map