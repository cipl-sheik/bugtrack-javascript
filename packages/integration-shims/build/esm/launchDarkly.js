import { consoleSandbox, defineIntegration, isBrowser } from "@bugtrack/core";
import { FAKE_FUNCTION } from "./common.js";
// src/launchDarkly.ts
/**
* This is a shim for the LaunchDarkly integration.
* We need this in order to not throw runtime errors when accidentally importing this on the server through a meta framework like Next.js.
*/
const launchDarklyIntegrationShim = defineIntegration((_options) => {
	if (!isBrowser()) consoleSandbox(() => {
		console.warn("The launchDarklyIntegration() can only be used in the browser.");
	});
	return { name: "LaunchDarkly" };
});
/**
* This is a shim for the LaunchDarkly flag used handler.
*/
function buildLaunchDarklyFlagUsedHandlerShim() {
	if (!isBrowser()) consoleSandbox(() => {
		console.warn("The buildLaunchDarklyFlagUsedHandler() can only be used in the browser.");
	});
	return {
		name: "bugtrack-flag-auditor",
		type: "flag-used",
		synchronous: true,
		method: FAKE_FUNCTION
	};
}
export { buildLaunchDarklyFlagUsedHandlerShim, launchDarklyIntegrationShim };

//# sourceMappingURL=launchDarkly.js.map