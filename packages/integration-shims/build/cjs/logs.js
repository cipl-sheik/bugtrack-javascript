let _bugtrack_core = require("@bugtrack/core");
const require_common = require("./common.js");
const require_debug_build = require("./debug-build.js");
// src/logs.ts
/**
* This is a shim for the logger namespace.
* It is needed in order for the CDN bundles to continue working when users add/remove logs
* from it, without changing their config. This is necessary for the loader mechanism.
*/
function logShim(_message, _attributes) {
	require_debug_build.DEBUG_BUILD && (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using BugTrack.logger.* even though this bundle does not include logs.");
	});
}
/**
* This is a shim for the logger.fmt template literal function.
* It is needed in order for the CDN bundles to continue working when users add/remove logs
* from it, without changing their config. This is necessary for the loader mechanism.
*/
function fmtShim(_strings, ..._values) {
	require_debug_build.DEBUG_BUILD && (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using BugTrack.logger.fmt even though this bundle does not include logs.");
	});
	return "";
}
const loggerShim = {
	trace: logShim,
	debug: logShim,
	info: logShim,
	warn: logShim,
	error: logShim,
	fatal: logShim,
	fmt: fmtShim
};
/**
* This is a shim for the consoleLoggingIntegration.
* It is needed in order for the CDN bundles to continue working when users add/remove logs
* from it, without changing their config. This is necessary for the loader mechanism.
*/
const consoleLoggingIntegrationShim = (0, _bugtrack_core.defineIntegration)((_options) => {
	require_debug_build.DEBUG_BUILD && (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using consoleLoggingIntegration() even though this bundle does not include logs.");
	});
	return {
		name: "ConsoleLogs",
		setup: require_common.FAKE_FUNCTION
	};
});
exports.consoleLoggingIntegrationShim = consoleLoggingIntegrationShim;
exports.loggerShim = loggerShim;

//# sourceMappingURL=logs.js.map