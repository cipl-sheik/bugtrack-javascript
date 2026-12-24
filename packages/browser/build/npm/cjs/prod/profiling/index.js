let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
// src/profiling/index.ts
/**
* Starts a manually controlled BugTrack UI profiling session.
*
* Profiling starts only when the integration sampled the current session and `profileLifecycle` is `manual`.
* While running, the profiler periodically sends profile chunks to BugTrack until `stopProfiler()` is called.
* It pauses while the tab is hidden and continues when the tab is visible again.
*/
function startProfiler() {
	const client = (0, _bugtrack_core.getClient)();
	if (!client) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("No BugTrack client available, profiling is not started");
		return;
	}
	if (!client.getIntegrationByName("BrowserProfiling")) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("BrowserProfiling integration is not available");
		return;
	}
	client.emit("startUIProfiler");
}
/**
* Stops a manually controlled BugTrack UI profiling session.
*
* Calls to stop will stop the profiler and flush the currently collected profile data to BugTrack.
*/
function stopProfiler() {
	const client = (0, _bugtrack_core.getClient)();
	if (!client) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("No BugTrack client available, profiling is not started");
		return;
	}
	if (!client.getIntegrationByName("BrowserProfiling")) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("ProfilingIntegration is not available");
		return;
	}
	client.emit("stopUIProfiler");
}
/**
* Profiler namespace for controlling the JS profiler in 'manual' mode.
*
* Requires the `browserProfilingIntegration` from the `@bugtrack/browser` package.
*/
const uiProfiler = {
	startProfiler,
	stopProfiler
};
exports.uiProfiler = uiProfiler;

//# sourceMappingURL=index.js.map