let _nuxt_kit = require("@nuxt/kit");
let _bugtrack_core = require("@bugtrack/core");
const require_addServerConfig = require("./addServerConfig.js");
const require_databaseConfig = require("./databaseConfig.js");
const require_middlewareConfig = require("./middlewareConfig.js");
const require_storageConfig = require("./storageConfig.js");
const require_utils = require("./utils.js");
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
	const moduleDirResolver = (0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href);
	const injectMode = moduleOptions.autoInjectServerBugTrack;
	const deprecatedInjectMode = injectMode === "top-level-import" || injectMode === "experimental_dynamic-import" ? injectMode : void 0;
	if (serverConfigFile && !deprecatedInjectMode) require_addServerConfig.addServerConfigPlugin(nuxt, serverConfigFile, !isNitroV3, hasCloudflareOptionsFile, moduleOptions._experimental?.vercelCronsMonitoring);
	if (isNitroV3) {
		(0, _nuxt_kit.addNitroPlugin)(moduleDirResolver.resolve("./runtime/plugins/handler.server"));
		(0, _nuxt_kit.addNitroPlugin)(moduleDirResolver.resolve("./runtime/plugins/update-route-name.server"));
	} else {
		(0, _nuxt_kit.addNitroPlugin)(moduleDirResolver.resolve("./runtime/plugins/handler-legacy.server"));
		(0, _nuxt_kit.addNitroPlugin)(moduleDirResolver.resolve("./runtime/plugins/update-route-name-legacy.server"));
	}
	addTunnelPlugin(serverApi);
	(0, _nuxt_kit.addNitroPlugin)(moduleDirResolver.resolve("./runtime/plugins/bugtrack.server"));
	require_middlewareConfig.addMiddlewareImports();
	require_storageConfig.addStorageInstrumentation(nuxt, !isNitroV3);
	require_databaseConfig.addDatabaseInstrumentation(nuxt.options.nitro, !isNitroV3, moduleOptions);
	require_utils.addRuntimeInjectionTraceDep(nuxt, isNitroV3);
	nuxt.hooks.hook("nitro:init", (nitro) => {
		if (nuxt.options?._prepare) return;
		require_middlewareConfig.addMiddlewareInstrumentation(nitro, isNitroV3);
		if (isNitroV3) require_storageConfig.addCacheStorageInstrumentation(nitro);
		if (!serverConfigFile) return;
		if (deprecatedInjectMode) {
			setupDeprecatedInjectMode(nitro, deprecatedInjectMode, isNitroV3, serverConfigFile, moduleOptions);
			return;
		}
		require_addServerConfig.addServerConfigShimWithWarning(nitro);
		if (moduleOptions.debug) (0, _bugtrack_core.consoleSandbox)(() => {
			console.log(`[BugTrack] Bundled \`${serverConfigFile}\` into the Nitro server build. The SDK initializes itself at server startup — no \`node --import\` preload needed.`);
		});
	});
}
function setupDeprecatedInjectMode(nitro, injectMode, isNitroV3, serverConfigFile, moduleOptions) {
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn(`[BugTrack] \`autoInjectServerBugTrack: '${injectMode}'\` is deprecated and will be removed in a future major version. The BugTrack server config is bundled into the Nitro server build by default now. Remove the option to use the default behavior.`);
	});
	if (injectMode === "top-level-import") {
		if (!(isNitroV3 && nitro.options.dev)) require_addServerConfig.addServerConfigToBuild(moduleOptions, nitro, serverConfigFile);
		require_addServerConfig.addBugTrackTopImport(moduleOptions, nitro);
	}
	if (injectMode === "experimental_dynamic-import") {
		require_addServerConfig.addDynamicImportEntryFileWrapper(nitro, serverConfigFile, moduleOptions);
		if (moduleOptions.debug) (0, _bugtrack_core.consoleSandbox)(() => {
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
	const moduleDirResolver = (0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href);
	(0, _nuxt_kit.addNitroPlugin)(moduleDirResolver.resolve(serverApi === "nitro3" ? "./runtime/plugins/tunnel.server" : "./runtime/plugins/tunnel-legacy.server"));
}
exports.addTunnelPlugin = addTunnelPlugin;
exports.setupNitroServer = setupNitroServer;

//# sourceMappingURL=nitroServer.js.map