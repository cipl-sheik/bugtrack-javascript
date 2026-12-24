import { consoleSandbox, defineIntegration } from "@bugtrack/core";
// src/ElementTiming.ts
/**
* This is a shim for the ElementTiming integration.
* It is needed in order for the CDN bundles to continue working when users add/remove metrics
* from it, without changing their config. This is necessary for the loader mechanism.
*/
const elementTimingIntegrationShim = defineIntegration(() => {
	consoleSandbox(() => {
		console.warn("You are using elementTimingIntegration() even though this bundle does not include element timing.");
	});
	return { name: "ElementTiming" };
});
export { elementTimingIntegrationShim };

//# sourceMappingURL=ElementTiming.js.map