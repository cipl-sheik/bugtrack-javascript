import { GLOBAL_OBJ, debug, normalizeTunnelBasePath, stringifyForCodeInjection } from "@bugtrack/core";
import { INSTRUMENTED_MODULE_NAMES } from "@bugtrack/server-utils/orchestrion/config";
import { bugtrackCommonJSInteropPlugin, bugtrackOrchestrionPlugin, commonJSInteropOptions } from "@bugtrack/server-utils/orchestrion/rollup";
import { RELEASE_GLOBAL } from "../common/release.js";
import { TUNNEL_BASE_PATH_GLOBAL } from "../common/tunnel.js";
import { getNitroRuntimeFilePath, getRuntimeRelease } from "../vite/release.js";
import { addBugTrackPluginToVite } from "../vite/bugtrackSolidStartVite.js";
import { addBugTrackTopImport, addDynamicImportEntryFileWrapper, addInstrumentationFileToBuild } from "./addInstrumentation.js";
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
	const tunnelBasePath = normalizeTunnelBasePath(server.baseURL);
	if (tunnelBasePath) GLOBAL_OBJ[TUNNEL_BASE_PATH_GLOBAL] = tunnelBasePath;
	const runtimeRelease = getRuntimeRelease(bugtrackPluginOptions);
	const viteConfig = solidStartConfig.vite;
	const vite = typeof viteConfig === "function" ? (...args) => addBugTrackPluginToVite(viteConfig(...args), bugtrackPluginOptions, tunnelBasePath, runtimeRelease) : addBugTrackPluginToVite(viteConfig, bugtrackPluginOptions, tunnelBasePath, runtimeRelease);
	const addBuildTimeInstrumentation = bugtrackPluginOptions.buildTimeInstrumentation !== false;
	const bugtrackNitroModule = (nitro) => {
		nitro.hooks.hook("rollup:before", async (nitro, rollupConfig) => {
			const bugtrackRollupConfig = rollupConfig;
			if (tunnelBasePath) bugtrackRollupConfig.plugins.push({
				name: "bugtrack-solidstart-tunnel-base-path",
				banner: `globalThis.${TUNNEL_BASE_PATH_GLOBAL} = ${stringifyForCodeInjection(tunnelBasePath)};`
			});
			if (runtimeRelease) bugtrackRollupConfig.plugins.push({
				name: "bugtrack-solidstart-release",
				banner: `globalThis.${RELEASE_GLOBAL} = ${stringifyForCodeInjection(runtimeRelease)};`
			});
			if (addBuildTimeInstrumentation) bugtrackRollupConfig.plugins.push(bugtrackOrchestrionPlugin({ buildTimeInstrumentation: bugtrackPluginOptions.buildTimeInstrumentation }), bugtrackCommonJSInteropPlugin());
			if (bugtrackSolidStartPluginOptions?.autoInjectServerBugTrack === "experimental_dynamic-import") {
				await addDynamicImportEntryFileWrapper({
					nitro,
					rollupConfig: bugtrackRollupConfig,
					bugtrackPluginOptions
				});
				bugtrackSolidStartPluginOptions.debug && debug.log("Wrapping the server entry file with a dynamic `import()`, so BugTrack can be preloaded before the server initializes.");
			} else {
				await addInstrumentationFileToBuild(nitro);
				if (bugtrackSolidStartPluginOptions?.autoInjectServerBugTrack === "top-level-import") await addBugTrackTopImport(nitro);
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
				...INSTRUMENTED_MODULE_NAMES,
				...IORedisDependencies
			])]
		};
		commonJS = {
			...commonJSInteropOptions(),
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
				getNitroRuntimeFilePath("tunnelPlugin.js"),
				...runtimeRelease ? [getNitroRuntimeFilePath("releasePlugin.js")] : []
			]
		}
	};
}
export { withBugTrack };

//# sourceMappingURL=withBugTrack.js.map