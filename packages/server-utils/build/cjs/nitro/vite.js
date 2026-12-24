Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_core = require("@bugtrack/core");
const require_module = require("../chunks/module.js");
// src/nitro/vite.ts
/**
* The Vite plugins that set up BugTrack in a Nitro app (`nitro/vite`).
*
* Like without BugTrack, Vite's `build.sourcemap` decides the source maps of the client and Nitro's `sourcemap` those
* of the server. So the BugTrack Vite plugin handles the client, and the BugTrack Nitro module the server: the same way
* as with the Nitro CLI.
*/
function bugtrackNitroVitePlugins(options, createBuildPluginManager) {
	const nitroPlugin = {
		name: "bugtrack-nitro",
		nitro: require_module.createBugTrackNitroModule(options, {
			installedBy: "vite",
			createBuildPluginManager
		})
	};
	if ((0, _bugtrack_core.resolveSourceMapsFeatures)(options.sourcemaps).legacyDisable === true) return [nitroPlugin];
	return [nitroPlugin, bugtrackNitroSkipEnvironmentsVitePlugin()];
}
const NITRO_ENVIRONMENT = "nitro";
/** `nitro/vite` writes each service to `<buildDir>/vite/services/<name>` and bundles that output into its own. */
const NITRO_SERVICE_OUT_DIR = /[\\/]vite[\\/]services[\\/][^\\/]+[\\/]?$/;
/** The `nitro` environment, whose output is the server, and the services that Nitro bundles into it. */
function isNitroEnvironment(environment) {
	return NITRO_ENVIRONMENT in environment.config.environments && (environment.name === NITRO_ENVIRONMENT || NITRO_SERVICE_OUT_DIR.test(environment.config.build.outDir));
}
/**
* Keeps debug ID injection and the source map upload of the BugTrack Vite plugin out of Nitro's environments, because
* the BugTrack Nitro module does both for the server output.
*/
function bugtrackNitroSkipEnvironmentsVitePlugin() {
	return {
		name: "bugtrack-nitro-skip-environments",
		apply: "build",
		configResolved(config) {
			for (const plugin of config.plugins) if (plugin.name === "bugtrack-vite-plugin") plugin.api?.skipEnvironment?.(isNitroEnvironment);
		}
	};
}
exports.bugtrackNitroVitePlugins = bugtrackNitroVitePlugins;

//# sourceMappingURL=vite.js.map