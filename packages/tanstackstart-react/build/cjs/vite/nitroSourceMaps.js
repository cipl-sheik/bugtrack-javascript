const require_runtime = require("../_virtual/_rolldown/runtime.js");
let node_fs_promises = require("node:fs/promises");
let node_path = require("node:path");
const require_bugtrackEnablesSourceMaps = require("./bugtrackEnablesSourceMaps.js");
node_path = require_runtime.__toESM(node_path);
// src/vite/nitroSourceMaps.ts
/** `nitro/vite` builds the final server in an environment with this name. */
const NITRO_ENVIRONMENT = "nitro";
/**
* Whether Nitro bundles the output of this environment again. With `nitro/vite`, every server environment besides
* `nitro` is a Nitro service, such as TanStack Start's `ssr` environment.
*/
function isNitroService(environment) {
	return environment.name !== "nitro" && environment.config.consumer === "server" && "nitro" in environment.config.environments;
}
/**
* Keeps the sources in the source maps of Nitro's server build. Enables these source maps, unless a Nitro config
* source or `build.rolldownOptions.output.sourcemap` of the Vite config sets them, or the Vite config disables them.
*/
function makeEnableNitroSourceMapsPlugin(options, state) {
	let viteConfigPreventsSourceMaps = false;
	return {
		name: "bugtrack-tanstackstart-nitro-source-maps",
		apply: "build",
		enforce: "pre",
		config(viteConfig) {
			state.sdkEnabledNitroSourceMaps = false;
			viteConfigPreventsSourceMaps = viteConfig.build?.sourcemap === false || hasOutputSourceMapSetting(viteConfig.build);
		},
		nitro: {
			name: "bugtrack-tanstackstart-nitro-source-maps",
			setup(nitro) {
				nitro.options.experimental.sourcemapMinify = false;
				const layers = nitro.options._c12?.layers;
				if (!layers || viteConfigPreventsSourceMaps || layers.some((layer) => hasNitroSourceMapSetting(layer.config)) || !require_bugtrackEnablesSourceMaps.bugtrackEnablesSourceMaps(options)) return;
				nitro.options.sourcemap = "hidden";
				state.sdkEnabledNitroSourceMaps = true;
				logDebug(options.debug, "Enabled source map generation for the Nitro server build with `nitro.sourcemap: 'hidden'`.");
			}
		}
	};
}
/**
* Nitro reads the output of its services as plain code, so its source maps would end at that output. Loading the
* service's source map with the code lets the bundler compose both maps to the original source files.
*/
function makeComposeNitroServiceSourceMapsPlugin() {
	return {
		name: "bugtrack-tanstackstart-nitro-service-source-maps",
		apply: "build",
		applyToEnvironment: (environment) => environment.name === NITRO_ENVIRONMENT,
		async load(id) {
			if (!getNitroServiceOutDirs(this.environment.config).some((outDir) => isInDirectory(id, outDir))) return null;
			try {
				const [code, map] = await Promise.all([(0, node_fs_promises.readFile)(id, "utf8"), (0, node_fs_promises.readFile)(`${id}.map`, "utf8")]);
				return {
					code,
					map
				};
			} catch {
				return null;
			}
		}
	};
}
/** The output directories of the environments that Nitro bundles again. Empty in a build without Nitro. */
function getNitroServiceOutDirs(config) {
	if (!("nitro" in config.environments)) return [];
	return Object.entries(config.environments).filter(([name, environment]) => name !== "nitro" && environment.consumer === "server").map(([, environment]) => node_path.resolve(config.root, environment.build.outDir));
}
function isInDirectory(file, directory) {
	const relativePath = node_path.relative(directory, file);
	return relativePath !== "" && relativePath !== ".." && !relativePath.startsWith(`..${node_path.sep}`) && !node_path.isAbsolute(relativePath);
}
/** `output.sourcemap` of the bundler config overrides `build.sourcemap` in the build output. */
function hasOutputSourceMapSetting(build) {
	return [build?.rolldownOptions?.output ?? [], build?.rollupOptions?.output ?? []].flat().some((output) => output.sourcemap !== void 0);
}
/** In a Nitro config, `output.sourcemap` of the bundler config overrides `sourcemap` in the build output. */
function hasNitroSourceMapSetting(config) {
	return [
		config?.sourcemap,
		config?.rollupConfig?.output?.sourcemap,
		config?.rolldownConfig?.output?.sourcemap
	].some((setting) => setting !== void 0);
}
/** Logs a message when the `debug` option is enabled. */
function logDebug(debug, message) {
	if (debug) console.log(`[BugTrack] ${message}`);
}
exports.NITRO_ENVIRONMENT = NITRO_ENVIRONMENT;
exports.hasOutputSourceMapSetting = hasOutputSourceMapSetting;
exports.isNitroService = isNitroService;
exports.logDebug = logDebug;
exports.makeComposeNitroServiceSourceMapsPlugin = makeComposeNitroServiceSourceMapsPlugin;
exports.makeEnableNitroSourceMapsPlugin = makeEnableNitroSourceMapsPlugin;

//# sourceMappingURL=nitroSourceMaps.js.map