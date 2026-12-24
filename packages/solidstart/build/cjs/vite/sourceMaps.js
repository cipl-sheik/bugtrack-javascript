let _bugtrack_bundler_plugins_vite = require("@bugtrack/bundler-plugins/vite");
let _bugtrack_core = require("@bugtrack/core");
// src/vite/sourceMaps.ts
/**
* The bundler plugin calls `sdkDeleteSourceMaps` when it decides, after `makeEnableSourceMapsVitePlugin`
* ran. It passes the name of an environment with its own `build.sourcemap`, and `undefined` for the
* top-level setting. The SDK only turns on the top-level maps. On SolidStart 2, Nitro's `sourcemap` decides the
* maps of the server instead, and the BugTrack Nitro module handles them (see `bugtrackNitroVitePlugins`).
*
* With `keepWhenUploadDisabled`, maps the SDK turned on stay with `disable: 'disable-upload'`.
* A user's own `filesToDeleteAfterUpload` replaces the SDK's deletion.
*/
function makeSourceMapDeletionOptions(sourcemaps, state, { keepWhenUploadDisabled }) {
	const sdkEnabledSourceMaps = (environment) => environment === void 0 && state.sdkEnabledSourceMaps;
	const keepSdkEnabledSourceMaps = keepWhenUploadDisabled && !!(0, _bugtrack_core.resolveSourceMapsFeatures)(sourcemaps).legacyDisable;
	return {
		deleteSourcemapsAfterUpload: sourcemaps?.deleteSourcemapsAfterUpload,
		sdkDeleteSourceMaps: sourcemaps?.delete === void 0 ? (environment) => sdkEnabledSourceMaps(environment) && !keepSdkEnabledSourceMaps && sourcemaps?.filesToDeleteAfterUpload === void 0 ? true : void 0 : void 0
	};
}
/**
* A BugTrack plugin for adding the @bugtrack/bundler-plugins/vite plugin to automatically upload source maps to BugTrack.
*
* @param runtimeRelease The release the server adds to the page (see `getRuntimeRelease`). When set, the release is
* only injected into the server builds.
*/
function makeAddBugTrackVitePlugin(options, state = { sdkEnabledSourceMaps: false }, runtimeRelease) {
	const { applicationKey, authToken, bundleSizeOptimizations, debug, errorHandler, headers, moduleMetadata, org, project, release, bugtrackUrl, silent, sourcemaps, telemetry } = options;
	const pluginOptions = {
		applicationKey,
		authToken: authToken ?? process.env.BUGTRACK_AUTH_TOKEN,
		bundleSizeOptimizations,
		debug: debug ?? false,
		errorHandler,
		headers,
		moduleMetadata,
		org: org ?? process.env.BUGTRACK_ORG,
		project: project ?? process.env.BUGTRACK_PROJECT,
		release,
		silent,
		telemetry: telemetry ?? true,
		url: bugtrackUrl,
		sourcemaps: {
			...sourcemaps,
			...makeSourceMapDeletionOptions(sourcemaps, state, { keepWhenUploadDisabled: false })
		},
		_metaOptions: { telemetry: { metaFramework: "solidstart" } }
	};
	if (!runtimeRelease) return (0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(pluginOptions);
	const isClientBuild = (config) => config.router?.target === "browser";
	return [...scopePlugins((0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(withoutReleaseInjection(pluginOptions)), { apply: isClientBuild }), ...scopePlugins((0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(pluginOptions), { apply: (config) => !isClientBuild(config) })];
}
/**
* SolidStart 2 counterpart of `makeAddBugTrackVitePlugin`, reading the flat `BuildTimeOptionsBase`
* fields rather than the nested `sourceMapsUploadOptions`.
*
* @param runtimeRelease The release the server adds to the page (see `getRuntimeRelease`). When set, the release is
* only injected into the server environments.
*/
function makeAddBugTrackVitePluginSolidStart2(options, state = { sdkEnabledSourceMaps: false }, runtimeRelease) {
	const { authToken, buildTimeInstrumentation: _buildTimeInstrumentation, debug, org, project, bugtrackUrl, sourcemaps, telemetry, ...passthroughOptions } = options;
	const pluginOptions = {
		...passthroughOptions,
		authToken: authToken ?? process.env.BUGTRACK_AUTH_TOKEN,
		debug: debug ?? false,
		org: org ?? process.env.BUGTRACK_ORG,
		project: project ?? process.env.BUGTRACK_PROJECT,
		telemetry: telemetry ?? true,
		url: bugtrackUrl,
		sourcemaps: {
			...sourcemaps,
			...makeSourceMapDeletionOptions(sourcemaps, state, { keepWhenUploadDisabled: true })
		},
		_metaOptions: { telemetry: { metaFramework: "solidstart" } }
	};
	if (!runtimeRelease) return (0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(pluginOptions);
	const clientPlugins = (0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(withoutReleaseInjection(pluginOptions));
	const serverPlugins = (0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(pluginOptions);
	for (const plugin of clientPlugins) plugin.api?.skipEnvironment((environment) => environment.config.consumer !== "client");
	for (const plugin of serverPlugins) plugin.api?.skipEnvironment((environment) => environment.config.consumer === "client");
	return [...clientPlugins.filter((plugin) => SKIPPABLE_PLUGINS.has(plugin.name)), ...serverPlugins];
}
/** The plugins of `bugtrackVitePlugin` that `api.skipEnvironment` keeps out of an environment. */
const SKIPPABLE_PLUGINS = /* @__PURE__ */ new Set(["bugtrack-vite-plugin", "bugtrack-vite-upload-staging"]);
function withoutReleaseInjection(options) {
	return {
		...options,
		release: {
			...options.release,
			inject: false
		}
	};
}
function scopePlugins(plugins, scope) {
	return plugins.map((plugin) => ({
		...plugin,
		...scope
	}));
}
/**
* A BugTrack plugin for SolidStart to enable "hidden" source maps if they are unset. Used by both
* SolidStart majors.
*/
function makeEnableSourceMapsVitePlugin(options, state = { sdkEnabledSourceMaps: false }) {
	return [{
		name: "bugtrack-solidstart-update-source-map-setting",
		apply: "build",
		enforce: "post",
		config(viteConfig) {
			const sourcemap = getUpdatedSourceMapSettings(viteConfig, options);
			state.sdkEnabledSourceMaps = sourcemap !== viteConfig.build?.sourcemap;
			return sourcemap === void 0 ? {} : { build: { sourcemap } };
		}
	}];
}
/** There are 3 ways to set up source map generation (https://github.com/bugtrack/bugtrack-javascript/issues/13993)
*
*     1. User explicitly disabled source maps
*       - keep this setting (emit a warning that errors won't be unminified in BugTrack)
*       - We won't upload anything
*
*     2. Users enabled source map generation (true, 'hidden', 'inline').
*       - keep this setting (don't do anything - like deletion - besides uploading)
*
*     3. Users didn't set source maps generation
*       - we enable 'hidden' source maps generation when BugTrack uploads the maps, or when
*         `sourcemaps.delete: false` keeps them for a manual upload. Otherwise we leave it unset
*       - without `sourcemaps.delete` we pass `sdkDeleteSourceMaps: true`, so the maps never
*         reach the build output
*
* --> only exported for testing
*/
function getUpdatedSourceMapSettings(viteConfig, bugtrackPluginOptions) {
	const viteSourceMap = viteConfig?.build?.sourcemap;
	let updatedSourceMapSetting = viteSourceMap;
	const settingKey = "vite.build.sourcemap";
	const debug = bugtrackPluginOptions?.debug;
	if (viteSourceMap === false) {
		updatedSourceMapSetting = viteSourceMap;
		if (debug) console.warn(`[BugTrack] Source map generation is currently disabled in your SolidStart configuration (\`${settingKey}: false \`). This setting is either a default setting or was explicitly set in your configuration. BugTrack won't override this setting. Without source maps, code snippets on the BugTrack Issues page will remain minified. To show unminified code, enable source maps in \`${settingKey}\` (e.g. by setting them to \`hidden\`).`);
		else console.warn("[BugTrack] Source map generation is disabled in your SolidStart configuration.");
	} else if (viteSourceMap && [
		"hidden",
		"inline",
		true
	].includes(viteSourceMap)) {
		updatedSourceMapSetting = viteSourceMap;
		debug && console.log(`[BugTrack] We discovered \`${settingKey}\` is set to \`${viteSourceMap.toString()}\`. BugTrack will keep this source map setting. This will un-minify the code snippet on the BugTrack Issue page.`);
	} else {
		updatedSourceMapSetting = void 0;
		const sourcemaps = bugtrackPluginOptions?.sourcemaps;
		const { injectDebugIds, upload, legacyDisable } = (0, _bugtrack_core.resolveSourceMapsFeatures)(sourcemaps);
		if (upload || legacyDisable === "disable-upload" || sourcemaps?.delete === false && injectDebugIds) {
			updatedSourceMapSetting = "hidden";
			const deletionMessage = sourcemaps?.delete === false || sourcemaps?.delete === void 0 && sourcemaps?.deleteSourcemapsAfterUpload === false ? " The source maps stay in the build output." : legacyDisable === "disable-upload" ? "" : " BugTrack removes the source maps from the build output.";
			debug && console.log(`[BugTrack] Enabled source map generation in the build options with \`${settingKey}: 'hidden'\`.${deletionMessage}`);
		}
	}
	return updatedSourceMapSetting;
}
exports.getUpdatedSourceMapSettings = getUpdatedSourceMapSettings;
exports.makeAddBugTrackVitePlugin = makeAddBugTrackVitePlugin;
exports.makeAddBugTrackVitePluginSolidStart2 = makeAddBugTrackVitePluginSolidStart2;
exports.makeEnableSourceMapsVitePlugin = makeEnableSourceMapsVitePlugin;

//# sourceMappingURL=sourceMaps.js.map