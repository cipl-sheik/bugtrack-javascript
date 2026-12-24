import { createBugTrackBuildPluginManager } from "@bugtrack/bundler-plugins/core";
import { createBugTrackNitroModule } from "@bugtrack/server-utils/nitro";
import { createNitroModule } from "./module.js";
// src/config.ts
/**
* Modifies the passed in Nitro configuration with automatic build-time instrumentation.
*/
function withBugTrackConfig(config, bugtrackOptions) {
	return addBugTrackNitroModules(config, bugtrackOptions ?? {});
}
/**
* Sets up the BugTrack Nitro module, useful for meta framework integrations.
*/
function setupBugTrackNitroModule(config, moduleOptions, _serverConfigFile) {
	return addBugTrackNitroModules(config, {
		...moduleOptions,
		buildTimeInstrumentation: false,
		serverConfigFile: false
	});
}
function addBugTrackNitroModules(config, options) {
	config.modules = [
		...config.modules || [],
		createNitroModule(),
		createBugTrackNitroModule(options, { createBuildPluginManager: createBugTrackBuildPluginManager })
	];
	return config;
}
export { setupBugTrackNitroModule, withBugTrackConfig };

//# sourceMappingURL=config.js.map