import { addPlugin, addPluginTemplate, addTemplate, addVitePlugin, createResolver, defineNuxtModule } from "@nuxt/kit";
import * as path from "path";
import { NUXT_BUILD_ASSETS_DIR_GLOBAL, NUXT_CDN_URL_GLOBAL } from "./common/buildAssets.js";
import { NUXT_BASE_PATH_GLOBAL } from "./common/tunnel.js";
import { setupCloudflareEntry } from "./vite/cloudflare.js";
import { addTunnelPlugin, setupNitroServer } from "./vite/nitroServer.js";
import { setupOrchestrion } from "./vite/orchestrion.js";
import { NUXT_RELEASE_RUNTIME_CONFIG_KEY, setupSourceMaps } from "./vite/sourceMaps.js";
import { enableNuxtTracingChannels } from "./vite/tracingChannel.js";
import { findCloudflareOptionsFile, findDefaultSdkInitFile, resolveServerApi } from "./vite/utils.js";
import { setupViteServer } from "./vite/viteServer.js";
import { stringifyForCodeInjection, warnOnConflictingSourceMapOptions } from "@bugtrack/core";
// src/module.ts
var module_default = defineNuxtModule({
	meta: {
		name: "@bugtrack/nuxt/module",
		configKey: "bugtrack",
		compatibility: { nuxt: ">=3.7.0" }
	},
	defaults: {},
	async setup(moduleOptionsParam, nuxt) {
		if (moduleOptionsParam?.enabled === false) return;
		const serverApi = resolveServerApi();
		const moduleOptions = {
			...moduleOptionsParam,
			autoInjectServerBugTrack: moduleOptionsParam.autoInjectServerBugTrack,
			experimental_entrypointWrappedFunctions: moduleOptionsParam.experimental_entrypointWrappedFunctions || [
				"default",
				"handler",
				"server"
			]
		};
		const moduleDirResolver = createResolver(import.meta.url);
		const buildDirResolver = createResolver(nuxt.options.buildDir);
		const clientConfigFile = await findDefaultSdkInitFile("client", nuxt, moduleOptions);
		if (clientConfigFile) {
			addPluginTemplate({
				mode: "client",
				filename: "bugtrack-client-config.mjs",
				order: 0,
				getContents: () => `
          import { defineNuxtPlugin, useRuntimeConfig } from "#imports";

          export default defineNuxtPlugin({
            name: 'bugtrack-client-config',
            async setup() {
              const runtimeConfig = useRuntimeConfig();
              globalThis.${NUXT_BASE_PATH_GLOBAL} = runtimeConfig.app.baseURL;
              globalThis.${NUXT_BUILD_ASSETS_DIR_GLOBAL} = runtimeConfig.app.buildAssetsDir;
              globalThis.${NUXT_CDN_URL_GLOBAL} = runtimeConfig.app.cdnURL;
              const bugtrackRelease = runtimeConfig.public.${NUXT_RELEASE_RUNTIME_CONFIG_KEY};
              if (bugtrackRelease) {
                globalThis.BUGTRACK_RELEASE = { id: bugtrackRelease };
              }
              await import("${buildDirResolver.resolve(`/${clientConfigFile}`)}")
            }
          });`
			});
			addPlugin({
				src: moduleDirResolver.resolve("./runtime/plugins/bugtrack.client"),
				mode: "client",
				order: 1
			});
		}
		const serverConfigFile = await findDefaultSdkInitFile("server", nuxt, moduleOptions);
		const cloudflareOptionsFile = await findCloudflareOptionsFile(nuxt, moduleOptions);
		const isMinNuxtV4 = parseInt(nuxt._version?.split(".")[0] ?? "3", 10) >= 4;
		if (serverConfigFile || cloudflareOptionsFile) await enableNuxtTracingChannels(nuxt, serverApi);
		setupOrchestrion(nuxt, serverApi, !!serverConfigFile, moduleOptions.buildTimeInstrumentation);
		if (cloudflareOptionsFile) setupCloudflareEntry(nuxt, cloudflareOptionsFile);
		if (serverApi === "nuxt") {
			if (serverConfigFile) setupViteServer(nuxt, serverConfigFile, moduleOptions);
		} else if (serverConfigFile || cloudflareOptionsFile) setupNitroServer(nuxt, serverApi, serverConfigFile, moduleOptions, !!cloudflareOptionsFile);
		else addTunnelPlugin(serverApi);
		if (isMinNuxtV4) addPlugin({
			src: moduleDirResolver.resolve("./runtime/plugins/route-detector.server"),
			mode: "server"
		});
		else addPlugin({
			src: moduleDirResolver.resolve("./runtime/plugins/route-detector-legacy.server"),
			mode: "server"
		});
		if (nuxt.options.experimental.ssrErrorBoundary) addPlugin({
			src: moduleDirResolver.resolve("./runtime/plugins/error-boundary.server"),
			mode: "server"
		});
		if (clientConfigFile || serverConfigFile || cloudflareOptionsFile) {
			warnOnConflictingSourceMapOptions(moduleOptions.sourcemaps);
			setupSourceMaps(moduleOptions, nuxt, addVitePlugin, !!clientConfigFile, serverApi === "nuxt");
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
			addVitePlugin({
				name: "bugtrack-nuxt-pages-data-virtual",
				resolveId: (id) => id === pagesDataVirtualModuleId ? `\0${pagesDataVirtualModuleId}` : null,
				load: (id) => id === `\0${pagesDataVirtualModuleId}` ? `export default ${stringifyForCodeInjection(pagesData, null, 2)};` : void 0
			});
		} else addTemplate({
			filename: "bugtrack--nuxt-pages-data.mjs",
			getContents: () => `export default ${stringifyForCodeInjection(pagesData, null, 2)};`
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
export { module_default as default };

//# sourceMappingURL=module.js.map