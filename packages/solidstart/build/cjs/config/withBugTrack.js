let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils_orchestrion_config = require("@bugtrack/server-utils/orchestrion/config");
let _bugtrack_server_utils_orchestrion_rollup = require("@bugtrack/server-utils/orchestrion/rollup");
const require_release = require("../common/release.js");
const require_tunnel = require("../common/tunnel.js");
const require_release$1 = require("../vite/release.js");
const require_bugtrackSolidStartVite = require("../vite/bugtrackSolidStartVite.js");
const require_addInstrumentation = require("./addInstrumentation.js");
// src/config/withBugTrack.ts
const IORedisDependencies = ["standard-as-callback"];
const defaultBugTrackSolidStartPluginOptions = { experimental_entrypointWrappedFunctions: [
	"default",
	"handler",
	"server"
] };
/**
* Modifies the passed in Solid Start configuration with build-time enhancements such as
* building the `instrument.server.ts` file into the appropriate build folder based on
* build preset.
*
* @param solidStartConfig A Solid Start configuration object, as usually passed to `defineConfig` in `app.config.ts|js`
* @param bugtrackSolidStartPluginOptions Options to configure the plugin
* @returns The modified config to be exported and passed back into `defineConfig`
*/
function withBugTrack(solidStartConfig = {}, bugtrackSolidStartPluginOptions) {
	const bugtrackPluginOptions = {
		...bugtrackSolidStartPluginOptions,
		...defaultBugTrackSolidStartPluginOptions
	};
	const server = solidStartConfig.server || {};
	const tunnelBasePath = (0, _bugtrack_core.normalizeTunnelBasePath)(server.baseURL);
	if (tunnelBasePath) _bugtrack_core.GLOBAL_OBJ[require_tunnel.TUNNEL_BASE_PATH_GLOBAL] = tunnelBasePath;
	const runtimeRelease = require_release$1.getRuntimeRelease(bugtrackPluginOptions);
	const viteConfig = solidStartConfig.vite;
	const vite = typeof viteConfig === "function" ? (...args) => require_bugtrackSolidStartVite.addBugTrackPluginToVite(viteConfig(...args), bugtrackPluginOptions, tunnelBasePath, runtimeRelease) : require_bugtrackSolidStartVite.addBugTrackPluginToVite(viteConfig, bugtrackPluginOptions, tunnelBasePath, runtimeRelease);
	const addBuildTimeInstrumentation = bugtrackPluginOptions.buildTimeInstrumentation !== false;
	const bugtrackNitroModule = (nitro) => {
		nitro.hooks.hook("rollup:before", async (nitro, rollupConfig) => {
			const bugtrackRollupConfig = rollupConfig;
			if (tunnelBasePath) bugtrackRollupConfig.plugins.push({
				name: "bugtrack-solidstart-tunnel-base-path",
				banner: `globalThis.${require_tunnel.TUNNEL_BASE_PATH_GLOBAL} = ${(0, _bugtrack_core.stringifyForCodeInjection)(tunnelBasePath)};`
			});
			if (runtimeRelease) bugtrackRollupConfig.plugins.push({
				name: "bugtrack-solidstart-release",
				banner: `globalThis.${require_release.RELEASE_GLOBAL} = ${(0, _bugtrack_core.stringifyForCodeInjection)(runtimeRelease)};`
			});
			if (addBuildTimeInstrumentation) bugtrackRollupConfig.plugins.push((0, _bugtrack_server_utils_orchestrion_rollup.bugtrackOrchestrionPlugin)({ buildTimeInstrumentation: bugtrackPluginOptions.buildTimeInstrumentation }), (0, _bugtrack_server_utils_orchestrion_rollup.bugtrackCommonJSInteropPlugin)());
			if (bugtrackSolidStartPluginOptions?.autoInjectServerBugTrack === "experimental_dynamic-import") {
				await require_addInstrumentation.addDynamicImportEntryFileWrapper({
					nitro,
					rollupConfig: bugtrackRollupConfig,
					bugtrackPluginOptions
				});
				bugtrackSolidStartPluginOptions.debug && _bugtrack_core.debug.log("Wrapping the server entry file with a dynamic `import()`, so BugTrack can be preloaded before the server initializes.");
			} else {
				await require_addInstrumentation.addInstrumentationFileToBuild(nitro);
				if (bugtrackSolidStartPluginOptions?.autoInjectServerBugTrack === "top-level-import") await require_addInstrumentation.addBugTrackTopImport(nitro);
			}
		});
	};
	const existingModules = server.modules || [];
	let externals = server.externals;
	let commonJS = server.commonJS;
	if (addBuildTimeInstrumentation) {
		const existingInline = externals?.inline || [];
		externals = {
			...externals,
			inline: [.../* @__PURE__ */ new Set([
				...existingInline,
				..._bugtrack_server_utils_orchestrion_config.INSTRUMENTED_MODULE_NAMES,
				...IORedisDependencies
			])]
		};
		commonJS = {
			...(0, _bugtrack_server_utils_orchestrion_rollup.commonJSInteropOptions)(),
			...commonJS
		};
	}
	return {
		...solidStartConfig,
		vite,
		server: {
			...server,
			externals,
			commonJS,
			modules: [...existingModules, bugtrackNitroModule],
			plugins: [
				...server.plugins || [],
				require_release$1.getNitroRuntimeFilePath("tunnelPlugin.js"),
				...runtimeRelease ? [require_release$1.getNitroRuntimeFilePath("releasePlugin.js")] : []
			]
		}
	};
}
exports.withBugTrack = withBugTrack;

//# sourceMappingURL=withBugTrack.js.map