import { addNitroPlugin, createResolver } from "@nuxt/kit";
import { consoleSandbox } from "@bugtrack/core";
import { addBugTrackTopImport, addDynamicImportEntryFileWrapper, addServerConfigPlugin, addServerConfigShimWithWarning, addServerConfigToBuild } from "./addServerConfig.js";
import { addDatabaseInstrumentation } from "./databaseConfig.js";
import { addMiddlewareImports, addMiddlewareInstrumentation } from "./middlewareConfig.js";
import { addCacheStorageInstrumentation, addStorageInstrumentation } from "./storageConfig.js";
import { addRuntimeInjectionTraceDep } from "./utils.js";
// src/vite/nitroServer.ts
/**
* Sets up the server SDK on the Nitro side: the server config plugin, the server plugins, and the
* middleware, storage and database instrumentation.
*
* Without a `serverConfigFile` (on Cloudflare, `withBugTrack` initializes the SDK), it sets up everything except the
* server config.
*/
function setupNitroServer(nuxt, serverApi, serverConfigFile, moduleOptions, hasCloudflareOptionsFile) {
	const isNitroV3 = serverApi === "nitro3";
	const moduleDirResolver = createResolver(import.meta.url);
	const injectMode = moduleOptions.autoInjectServerBugTrack;
	const deprecatedInjectMode = injectMode === "top-level-import" || injectMode === "experimental_dynamic-import" ? injectMode : void 0;
	if (serverConfigFile && !deprecatedInjectMode) addServerConfigPlugin(nuxt, serverConfigFile, !isNitroV3, hasCloudflareOptionsFile, moduleOptions._experimental?.vercelCronsMonitoring);
	if (isNitroV3) {
		addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/handler.server"));
		addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/update-route-name.server"));
	} else {
		addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/handler-legacy.server"));
		addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/update-route-name-legacy.server"));
	}
	addTunnelPlugin(serverApi);
	addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/bugtrack.server"));
	addMiddlewareImports();
	addStorageInstrumentation(nuxt, !isNitroV3);
	addDatabaseInstrumentation(nuxt.options.nitro, !isNitroV3, moduleOptions);
	addRuntimeInjectionTraceDep(nuxt, isNitroV3);
	nuxt.hooks.hook("nitro:init", (nitro) => {
		if (nuxt.options?._prepare) return;
		addMiddlewareInstrumentation(nitro, isNitroV3);
		if (isNitroV3) addCacheStorageInstrumentation(nitro);
		if (!serverConfigFile) return;
		if (deprecatedInjectMode) {
			setupDeprecatedInjectMode(nitro, deprecatedInjectMode, isNitroV3, serverConfigFile, moduleOptions);
			return;
		}
		addServerConfigShimWithWarning(nitro);
		if (moduleOptions.debug) consoleSandbox(() => {
			console.log(`[BugTrack] Bundled \`${serverConfigFile}\` into the Nitro server build. The SDK initializes itself at server startup — no \`node --import\` preload needed.`);
		});
	});
}
function setupDeprecatedInjectMode(nitro, injectMode, isNitroV3, serverConfigFile, moduleOptions) {
	consoleSandbox(() => {
		console.warn(`[BugTrack] \`autoInjectServerBugTrack: '${injectMode}'\` is deprecated and will be removed in a future major version. The BugTrack server config is bundled into the Nitro server build by default now. Remove the option to use the default behavior.`);
	});
	if (injectMode === "top-level-import") {
		if (!(isNitroV3 && nitro.options.dev)) addServerConfigToBuild(moduleOptions, nitro, serverConfigFile);
		addBugTrackTopImport(moduleOptions, nitro);
	}
	if (injectMode === "experimental_dynamic-import") {
		addDynamicImportEntryFileWrapper(nitro, serverConfigFile, moduleOptions);
		if (moduleOptions.debug) consoleSandbox(() => {
			console.log("[BugTrack] Wrapping the server entry file with a dynamic `import()`, so BugTrack can be preloaded before the server initializes.");
		});
	}
}
/**
* Adds the plugin that sets the managed tunnel's base path. The Cloudflare setup has no server config file, so it skips
* `setupNitroServer` and adds this on its own.
*/
function addTunnelPlugin(serverApi) {
	if (serverApi === "nuxt") return;
	const moduleDirResolver = createResolver(import.meta.url);
	addNitroPlugin(moduleDirResolver.resolve(serverApi === "nitro3" ? "./runtime/plugins/tunnel.server" : "./runtime/plugins/tunnel-legacy.server"));
}
export { addTunnelPlugin, setupNitroServer };

//# sourceMappingURL=nitroServer.js.map