let _bugtrack_core = require("@bugtrack/core");
const require_common = require("./common.js");
// src/launchDarkly.ts
/**
* This is a shim for the LaunchDarkly integration.
* We need this in order to not throw runtime errors when accidentally importing this on the server through a meta framework like Next.js.
*/
const launchDarklyIntegrationShim = (0, _bugtrack_core.defineIntegration)((_options) => {
	if (!(0, _bugtrack_core.isBrowser)()) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("The launchDarklyIntegration() can only be used in the browser.");
	});
	return { name: "LaunchDarkly" };
});
/**
* This is a shim for the LaunchDarkly flag used handler.
*/
function buildLaunchDarklyFlagUsedHandlerShim() {
	if (!(0, _bugtrack_core.isBrowser)()) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("The buildLaunchDarklyFlagUsedHandler() can only be used in the browser.");
	});
	return {
		name: "bugtrack-flag-auditor",
		type: "flag-used",
		synchronous: true,
		method: require_common.FAKE_FUNCTION
	};
}
exports.buildLaunchDarklyFlagUsedHandlerShim = buildLaunchDarklyFlagUsedHandlerShim;
exports.launchDarklyIntegrationShim = launchDarklyIntegrationShim;

//# sourceMappingURL=launchDarkly.js.map