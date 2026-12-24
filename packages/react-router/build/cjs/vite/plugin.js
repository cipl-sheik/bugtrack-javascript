let _bugtrack_server_utils_orchestrion_vite = require("@bugtrack/server-utils/orchestrion/vite");
const require_makeClientReleasePlugin = require("./makeClientReleasePlugin.js");
const require_makeConfigInjectorPlugin = require("./makeConfigInjectorPlugin.js");
const require_makeCustomBugTrackVitePlugins = require("./makeCustomBugTrackVitePlugins.js");
const require_makeEnableSourceMapsPlugin = require("./makeEnableSourceMapsPlugin.js");
const require_makeServerBuildCapturePlugin = require("./makeServerBuildCapturePlugin.js");
const require_makeTunnelBasePathPlugin = require("./makeTunnelBasePathPlugin.js");
// src/vite/plugin.ts
/**
* A Vite plugin for BugTrack that handles source map uploads and bundle size optimizations.
*
* @param options - Configuration options for the BugTrack Vite plugin
* @param viteConfig - The Vite user config object
* @returns An array of Vite plugins
*/
async function bugtrackReactRouter(options = {}, viteConfig) {
	const plugins = [];
	plugins.push(require_makeConfigInjectorPlugin.makeConfigInjectorPlugin(options));
	plugins.push(require_makeServerBuildCapturePlugin.makeServerBuildCapturePlugin());
	plugins.push(require_makeTunnelBasePathPlugin.makeTunnelBasePathPlugin());
	if (process.env.NODE_ENV !== "development" && viteConfig.command === "build" && viteConfig.mode !== "development") {
		plugins.push((0, _bugtrack_server_utils_orchestrion_vite.bugtrackOrchestrionPlugin)({ buildTimeInstrumentation: options.buildTimeInstrumentation }));
		plugins.push(require_makeEnableSourceMapsPlugin.makeEnableSourceMapsPlugin(options));
		const bugtrackVitePlugins = await require_makeCustomBugTrackVitePlugins.makeCustomBugTrackVitePlugins(options);
		const clientRelease = require_makeClientReleasePlugin.getClientRelease(options);
		if (clientRelease) plugins.push(require_makeClientReleasePlugin.makeClientReleasePlugin(clientRelease));
		plugins.push(...bugtrackVitePlugins);
	}
	return plugins;
}
exports.bugtrackReactRouter = bugtrackReactRouter;

//# sourceMappingURL=plugin.js.map