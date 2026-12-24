import { getDisabledSourcemapsOptions } from "@bugtrack/bundler-plugins/core";
import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { resolveSourceMapsFeatures, stringifyForCodeInjection, warnOnConflictingSourceMapOptions, warnOnRemovedBuildOptions } from "@bugtrack/core";
import { makeBuildInstrumentationFilePlugin } from "./buildInstrumentationFile.js";
import { makeAddBugTrackVitePlugin, makeEnableSourceMapsVitePlugin } from "./sourceMaps.js";
// src/vite/bugtrackSolidStartVite.ts
/**
* Various BugTrack vite plugins to be used for SolidStart.
*/
const bugtrackSolidStartVite = (options = {}, tunnelBasePath = "", runtimeRelease) => {
	warnOnRemovedBuildOptions(options, ["unstable_bugtrackVitePluginOptions"]);
	warnOnConflictingSourceMapOptions(options.sourcemaps);
	const bugtrackPlugins = [{
		name: "bugtrack-solidstart-tunnel-base-path",
		config: () => ({ define: { __BUGTRACK_SOLIDSTART_TUNNEL_BASE_PATH__: stringifyForCodeInjection(tunnelBasePath) } })
	}];
	if (options.autoInjectServerBugTrack !== "experimental_dynamic-import") bugtrackPlugins.push(makeBuildInstrumentationFilePlugin(options, tunnelBasePath));
	if (process.env.NODE_ENV !== "development") {
		if (resolveSourceMapsFeatures(options.sourcemaps).legacyDisable !== true) {
			const sourceMapState = { sdkEnabledSourceMaps: false };
			bugtrackPlugins.push(...makeEnableSourceMapsVitePlugin(options, sourceMapState), ...makeAddBugTrackVitePlugin(options, sourceMapState, runtimeRelease));
		} else bugtrackPlugins.push(...bugtrackVitePlugin(getDisabledSourcemapsOptions({ debug: options.debug })));
	}
	return bugtrackPlugins;
};
/**
* Helper to add the BugTrack SolidStart vite plugin to a vite config.
*/
const addBugTrackPluginToVite = (config = {}, options, tunnelBasePath, runtimeRelease) => {
	const plugins = Array.isArray(config.plugins) ? [...config.plugins] : [];
	plugins.unshift(bugtrackSolidStartVite(options, tunnelBasePath, runtimeRelease));
	return {
		...config,
		plugins
	};
};
export { addBugTrackPluginToVite, bugtrackSolidStartVite };

//# sourceMappingURL=bugtrackSolidStartVite.js.map