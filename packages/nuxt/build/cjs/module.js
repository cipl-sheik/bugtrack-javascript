const require_runtime = require("./_virtual/_rolldown/runtime.js");
let _nuxt_kit = require("@nuxt/kit");
let path = require("path");
const require_buildAssets = require("./common/buildAssets.js");
const require_tunnel = require("./common/tunnel.js");
const require_cloudflare = require("./vite/cloudflare.js");
const require_nitroServer = require("./vite/nitroServer.js");
const require_orchestrion = require("./vite/orchestrion.js");
const require_sourceMaps = require("./vite/sourceMaps.js");
const require_tracingChannel = require("./vite/tracingChannel.js");
const require_utils = require("./vite/utils.js");
const require_viteServer = require("./vite/viteServer.js");
let _bugtrack_core = require("@bugtrack/core");
path = require_runtime.__toESM(path);
// src/module.ts
var module_default = (0, _nuxt_kit.defineNuxtModule)({
	meta: {
		name: "@bugtrack/nuxt/module",
		configKey: "bugtrack",
		compatibility: { nuxt: ">=3.7.0" }
	},
	defaults: {},
	async setup(moduleOptionsParam, nuxt) {
		if (moduleOptionsParam?.enabled === false) return;
		const serverApi = require_utils.resolveServerApi();
		const moduleOptions = {
			...moduleOptionsParam,
			autoInjectServerBugTrack: moduleOptionsParam.autoInjectServerBugTrack,
			experimental_entrypointWrappedFunctions: moduleOptionsParam.experimental_entrypointWrappedFunctions || [
				"default",
				"handler",
				"server"
			]
		};
		const moduleDirResolver = (0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href);
		const buildDirResolver = (0, _nuxt_kit.createResolver)(nuxt.options.buildDir);
		const clientConfigFile = await require_utils.findDefaultSdkInitFile("client", nuxt, moduleOptions);
		if (clientConfigFile) {
			(0, _nuxt_kit.addPluginTemplate)({
				mode: "client",
				filename: "bugtrack-client-config.mjs",
				order: 0,
				getContents: () => `
          import { defineNuxtPlugin, useRuntimeConfig } from "#imports";

          export default defineNuxtPlugin({
            name: 'bugtrack-client-config',
            async setup() {
              const runtimeConfig = useRuntimeConfig();
              globalThis.${require_tunnel.NUXT_BASE_PATH_GLOBAL} = runtimeConfig.app.baseURL;
              globalThis.${require_buildAssets.NUXT_BUILD_ASSETS_DIR_GLOBAL} = runtimeConfig.app.buildAssetsDir;
              globalThis.${require_buildAssets.NUXT_CDN_URL_GLOBAL} = runtimeConfig.app.cdnURL;
              const bugtrackRelease = runtimeConfig.public.${require_sourceMaps.NUXT_RELEASE_RUNTIME_CONFIG_KEY};
              if (bugtrackRelease) {
                globalThis.BUGTRACK_RELEASE = { id: bugtrackRelease };
              }
              await import("${buildDirResolver.resolve(`/${clientConfigFile}`)}")
            }
          });`
			});
			(0, _nuxt_kit.addPlugin)({
				src: moduleDirResolver.resolve("./runtime/plugins/bugtrack.client"),
				mode: "client",
				order: 1
			});
		}
		const serverConfigFile = await require_utils.findDefaultSdkInitFile("server", nuxt, moduleOptions);
		const cloudflareOptionsFile = await require_utils.findCloudflareOptionsFile(nuxt, moduleOptions);
		const isMinNuxtV4 = parseInt(nuxt._version?.split(".")[0] ?? "3", 10) >= 4;
		if (serverConfigFile || cloudflareOptionsFile) await require_tracingChannel.enableNuxtTracingChannels(nuxt, serverApi);
		require_orchestrion.setupOrchestrion(nuxt, serverApi, !!serverConfigFile, moduleOptions.buildTimeInstrumentation);
		if (cloudflareOptionsFile) require_cloudflare.setupCloudflareEntry(nuxt, cloudflareOptionsFile);
		if (serverApi === "nuxt") {
			if (serverConfigFile) require_viteServer.setupViteServer(nuxt, serverConfigFile, moduleOptions);
		} else if (serverConfigFile || cloudflareOptionsFile) require_nitroServer.setupNitroServer(nuxt, serverApi, serverConfigFile, moduleOptions, !!cloudflareOptionsFile);
		else require_nitroServer.addTunnelPlugin(serverApi);
		if (isMinNuxtV4) (0, _nuxt_kit.addPlugin)({
			src: moduleDirResolver.resolve("./runtime/plugins/route-detector.server"),
			mode: "server"
		});
		else (0, _nuxt_kit.addPlugin)({
			src: moduleDirResolver.resolve("./runtime/plugins/route-detector-legacy.server"),
			mode: "server"
		});
		if (nuxt.options.experimental.ssrErrorBoundary) (0, _nuxt_kit.addPlugin)({
			src: moduleDirResolver.resolve("./runtime/plugins/error-boundary.server"),
			mode: "server"
		});
		if (clientConfigFile || serverConfigFile || cloudflareOptionsFile) {
			(0, _bugtrack_core.warnOnConflictingSourceMapOptions)(moduleOptions.sourcemaps);
			require_sourceMaps.setupSourceMaps(moduleOptions, nuxt, _nuxt_kit.addVitePlugin, !!clientConfigFile, serverApi === "nuxt");
		}
		let pagesData = [];
		nuxt.hooks.hook("pages:extend", (pages) => {
			pagesData = pages.map((page) => ({
				file: page.file,
				path: page.path
			})).filter((page) => {
				return page.path.includes(":") || page?.file?.includes("[");
			});
		});
		if (isMinNuxtV4) {
			const pagesDataVirtualModuleId = "#bugtrack/nuxt-pages-data.mjs";
			(0, _nuxt_kit.addVitePlugin)({
				name: "bugtrack-nuxt-pages-data-virtual",
				resolveId: (id) => id === pagesDataVirtualModuleId ? `\0${pagesDataVirtualModuleId}` : null,
				load: (id) => id === `\0${pagesDataVirtualModuleId}` ? `export default ${(0, _bugtrack_core.stringifyForCodeInjection)(pagesData, null, 2)};` : void 0
			});
		} else (0, _nuxt_kit.addTemplate)({
			filename: "bugtrack--nuxt-pages-data.mjs",
			getContents: () => `export default ${(0, _bugtrack_core.stringifyForCodeInjection)(pagesData, null, 2)};`
		});
		nuxt.hook("prepare:types", (options) => {
			const tsConfig = options.tsConfig;
			if (!tsConfig.include) tsConfig.include = [];
			if (clientConfigFile) {
				const relativePath = path.relative(nuxt.options.buildDir, clientConfigFile);
				tsConfig.include.push(relativePath);
			}
			if (serverConfigFile) {
				const relativePath = path.relative(nuxt.options.buildDir, serverConfigFile);
				tsConfig.include.push(relativePath);
			}
			if (cloudflareOptionsFile) {
				const relativePath = path.relative(nuxt.options.buildDir, cloudflareOptionsFile);
				tsConfig.include.push(relativePath);
			}
		});
	}
});
module.exports = module_default;

//# sourceMappingURL=module.js.map