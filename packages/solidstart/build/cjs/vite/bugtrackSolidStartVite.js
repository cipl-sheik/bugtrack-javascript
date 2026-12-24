let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_bundler_plugins_vite = require("@bugtrack/bundler-plugins/vite");
let _bugtrack_core = require("@bugtrack/core");
const require_buildInstrumentationFile = require("./buildInstrumentationFile.js");
const require_sourceMaps = require("./sourceMaps.js");
// src/vite/bugtrackSolidStartVite.ts
/**
* Various BugTrack vite plugins to be used for SolidStart.
*/
const bugtrackSolidStartVite = (options = {}, tunnelBasePath = "", runtimeRelease) => {
	(0, _bugtrack_core.warnOnRemovedBuildOptions)(options, ["unstable_bugtrackVitePluginOptions"]);
	(0, _bugtrack_core.warnOnConflictingSourceMapOptions)(options.sourcemaps);
	const bugtrackPlugins = [{
		name: "bugtrack-solidstart-tunnel-base-path",
		config: () => ({ define: { __BUGTRACK_SOLIDSTART_TUNNEL_BASE_PATH__: (0, _bugtrack_core.stringifyForCodeInjection)(tunnelBasePath) } })
	}];
	if (options.autoInjectServerBugTrack !== "experimental_dynamic-import") bugtrackPlugins.push(require_buildInstrumentationFile.makeBuildInstrumentationFilePlugin(options, tunnelBasePath));
	if (process.env.NODE_ENV !== "development") {
		if ((0, _bugtrack_core.resolveSourceMapsFeatures)(options.sourcemaps).legacyDisable !== true) {
			const sourceMapState = { sdkEnabledSourceMaps: false };
			bugtrackPlugins.push(...require_sourceMaps.makeEnableSourceMapsVitePlugin(options, sourceMapState), ...require_sourceMaps.makeAddBugTrackVitePlugin(options, sourceMapState, runtimeRelease));
		} else bugtrackPlugins.push(...(0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)((0, _bugtrack_bundler_plugins_core.getDisabledSourcemapsOptions)({ debug: options.debug })));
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
exports.addBugTrackPluginToVite = addBugTrackPluginToVite;
exports.bugtrackSolidStartVite = bugtrackSolidStartVite;

//# sourceMappingURL=bugtrackSolidStartVite.js.map