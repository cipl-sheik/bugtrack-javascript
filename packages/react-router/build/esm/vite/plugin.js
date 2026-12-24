import { bugtrackOrchestrionPlugin } from "@bugtrack/server-utils/orchestrion/vite";
import { getClientRelease, makeClientReleasePlugin } from "./makeClientReleasePlugin.js";
import { makeConfigInjectorPlugin } from "./makeConfigInjectorPlugin.js";
import { makeCustomBugTrackVitePlugins } from "./makeCustomBugTrackVitePlugins.js";
import { makeEnableSourceMapsPlugin } from "./makeEnableSourceMapsPlugin.js";
import { makeServerBuildCapturePlugin } from "./makeServerBuildCapturePlugin.js";
import { makeTunnelBasePathPlugin } from "./makeTunnelBasePathPlugin.js";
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
	plugins.push(makeConfigInjectorPlugin(options));
	plugins.push(makeServerBuildCapturePlugin());
	plugins.push(makeTunnelBasePathPlugin());
	if (process.env.NODE_ENV !== "development" && viteConfig.command === "build" && viteConfig.mode !== "development") {
		plugins.push(bugtrackOrchestrionPlugin({ buildTimeInstrumentation: options.buildTimeInstrumentation }));
		plugins.push(makeEnableSourceMapsPlugin(options));
		const bugtrackVitePlugins = await makeCustomBugTrackVitePlugins(options);
		const clientRelease = getClientRelease(options);
		if (clientRelease) plugins.push(makeClientReleasePlugin(clientRelease));
		plugins.push(...bugtrackVitePlugins);
	}
	return plugins;
}
export { bugtrackReactRouter };

//# sourceMappingURL=plugin.js.map