let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_bundler_plugins_rollup = require("@bugtrack/bundler-plugins/rollup");
let _bugtrack_bundler_plugins_vite = require("@bugtrack/bundler-plugins/vite");
let _bugtrack_core = require("@bugtrack/core");
const require_sourceMapDeletion = require("./sourceMapDeletion.js");
const require_bugtrackVitePlugin = require("./bugtrackVitePlugin.js");
const require_sourceMapSettings = require("./sourceMapSettings.js");
// src/vite/sourceMaps.ts
/** The public runtime config key that gives the release to the client SDK. */
const NUXT_RELEASE_RUNTIME_CONFIG_KEY = "_bugtrackRelease";
/**
*  Setup source maps for BugTrack inside the Nuxt module during build time (in Vite for Nuxt and Rollup for Nitro).
*/
function setupSourceMaps(moduleOptions, nuxt, addVitePlugin, hasClientConfigFile = false, viteServer = false) {
	(0, _bugtrack_core.warnOnRemovedBuildOptions)(moduleOptions, ["unstable_bugtrackBundlerPluginOptions"]);
	const isDebug = moduleOptions.debug;
	const sourceMapsEnabled = (0, _bugtrack_core.resolveSourceMapsFeatures)(moduleOptions.sourcemaps).legacyDisable !== true;
	const shouldDeleteFilesFallback = {
		client: true,
		server: true
	};
	nuxt.hook("modules:done", () => {
		if (sourceMapsEnabled && !nuxt.options.dev && !nuxt.options?._prepare) {
			const previousSourceMapSettings = changeNuxtSourceMapSettings(nuxt, moduleOptions);
			const bugtrackEnabled = require_sourceMapSettings.bugtrackEnablesSourceMaps(moduleOptions);
			shouldDeleteFilesFallback.client = bugtrackEnabled && previousSourceMapSettings.client === "unset";
			shouldDeleteFilesFallback.server = bugtrackEnabled && previousSourceMapSettings.server === "unset";
			if (isDebug) require_sourceMapDeletion.logBugTrackEnabledSourceMaps(shouldDeleteFilesFallback, moduleOptions.sourcemaps?.delete);
		}
	});
	if (sourceMapsEnabled && !nuxt.options.dev && !nuxt.options?._prepare) {
		addVitePlugin([require_bugtrackVitePlugin.validateSourceMapsOptionsPlugin({
			nuxt,
			moduleOptions,
			sourceMapsEnabled
		})], {
			dev: false,
			build: true
		});
		const clientPluginOptions = {
			...getPluginOptions(moduleOptions),
			bundleSizeOptimizations: moduleOptions.bundleSizeOptimizations
		};
		addVitePlugin((0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(require_sourceMapDeletion.withClientSourceMapDeletion(hasClientConfigFile ? moveClientReleaseToRuntimeConfig(nuxt, moduleOptions, clientPluginOptions) : clientPluginOptions, moduleOptions.sourcemaps, shouldDeleteFilesFallback)), {
			dev: false,
			build: true,
			server: false
		});
		if (viteServer) addVitePlugin((0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(require_sourceMapDeletion.withClientSourceMapDeletion(clientPluginOptions, moduleOptions.sourcemaps, shouldDeleteFilesFallback, true)), {
			dev: false,
			build: true,
			client: false
		});
	}
	nuxt.hook("nitro:config", (nitroConfig) => {
		if (nitroConfig.dev || nuxt.options?._prepare) return;
		nitroConfig.rollupConfig ?? (nitroConfig.rollupConfig = {});
		if (nitroConfig.rollupConfig.plugins === null || nitroConfig.rollupConfig.plugins === void 0) nitroConfig.rollupConfig.plugins = [];
		else if (!Array.isArray(nitroConfig.rollupConfig.plugins)) nitroConfig.rollupConfig.plugins = [nitroConfig.rollupConfig.plugins];
		if (!sourceMapsEnabled) {
			nitroConfig.rollupConfig.plugins.push((0, _bugtrack_bundler_plugins_rollup.bugtrackRollupPlugin)((0, _bugtrack_bundler_plugins_core.getDisabledSourcemapsOptions)({
				debug: moduleOptions.debug,
				injectModuleVersions: true,
				_metaOptions: { projectRoot: nuxt.options.rootDir }
			})));
			return;
		}
		validateNitroSourceMapSettings(nuxt, nitroConfig, moduleOptions);
		require_sourceMapDeletion.applyNitroSourceMapSettings(nitroConfig, shouldDeleteFilesFallback, moduleOptions.sourcemaps?.delete);
		if (isDebug) console.log("[BugTrack] Adding BugTrack Rollup plugin to the server runtime.");
		const serverPluginOptions = require_sourceMapDeletion.withoutSourceMapDeletion(getPluginOptions(moduleOptions, shouldDeleteFilesFallback));
		nitroConfig.rollupConfig.plugins.push((0, _bugtrack_bundler_plugins_rollup.bugtrackRollupPlugin)({
			...serverPluginOptions,
			injectModuleVersions: true,
			_metaOptions: {
				...serverPluginOptions._metaOptions,
				projectRoot: nuxt.options.rootDir
			}
		}));
	});
	nuxt.hook("nitro:init", (nitro) => {
		if (sourceMapsEnabled && !nitro.options.dev && !nuxt.options?._prepare) {
			var _nitro$options;
			const publicDir = nitro.options.output.publicDir;
			shouldDeleteFilesFallback.serverDir = nitro.options.output.serverDir;
			if (!require_sourceMapDeletion.isViteBuilder(nuxt)) shouldDeleteFilesFallback.publicDir = publicDir;
			const rollupConfig = (_nitro$options = nitro.options).rollupConfig ?? (_nitro$options.rollupConfig = { output: {} });
			rollupConfig.plugins = [rollupConfig.plugins, {
				name: "bugtrack-nuxt-public-source-map-deletion",
				async buildStart() {
					await require_sourceMapDeletion.deletePublicSourceMaps(getPluginOptions(moduleOptions, shouldDeleteFilesFallback), publicDir);
				}
			}];
		}
	});
	nuxt.hook("close", async () => {
		if (sourceMapsEnabled && !nuxt.options.dev && !nuxt.options?._prepare) await require_sourceMapDeletion.deleteSourceMapsAfterBuild(getPluginOptions(moduleOptions, shouldDeleteFilesFallback));
	});
}
/**
* The release usually changes on every commit. Injected into the client's startup chunks, it gives them, and every
* chunk that imports them, new content hashes on every release. Nuxt serializes the public runtime config into the
* page instead, from where the client config plugin hands it to the SDK.
*/
function moveClientReleaseToRuntimeConfig(nuxt, moduleOptions, pluginOptions) {
	if (moduleOptions.release?.inject === false) return pluginOptions;
	const release = (0, _bugtrack_bundler_plugins_core.resolveReleaseName)(moduleOptions.release?.name);
	if (release) nuxt.options.runtimeConfig.public[NUXT_RELEASE_RUNTIME_CONFIG_KEY] = release;
	return {
		...pluginOptions,
		release: {
			...pluginOptions.release,
			...release && { name: release },
			inject: false
		}
	};
}
/**
* Normalizes the beginning of a path from e.g. ../../../ to ./
*/
function normalizePath(path) {
	return path.replace(/^(\.\.\/)+/, "./");
}
/**
*  Generates source maps upload options for the BugTrack Vite and Rollup plugin.
*
*  Only exported for Testing purposes.
*/
function getPluginOptions(moduleOptions, shouldDeleteFilesFallback) {
	const sourcemapsOptions = moduleOptions.sourcemaps || {};
	const filesToDeleteAfterUpload = resolveFilesToDeleteAfterUpload(moduleOptions, shouldDeleteFilesFallback);
	return {
		applicationKey: moduleOptions.applicationKey,
		org: moduleOptions.org ?? process.env.BUGTRACK_ORG,
		project: moduleOptions.project ?? process.env.BUGTRACK_PROJECT,
		authToken: moduleOptions.authToken ?? process.env.BUGTRACK_AUTH_TOKEN,
		telemetry: moduleOptions.telemetry ?? true,
		url: moduleOptions.bugtrackUrl ?? process.env.BUGTRACK_URL,
		headers: moduleOptions.headers,
		debug: moduleOptions.debug ?? false,
		silent: moduleOptions.silent ?? false,
		errorHandler: moduleOptions.errorHandler,
		bundleSizeOptimizations: moduleOptions.bundleSizeOptimizations && {
			...moduleOptions.bundleSizeOptimizations,
			excludeTracing: (0, _bugtrack_core.resolveExcludeTracing)(moduleOptions.bundleSizeOptimizations.excludeTracing).server
		},
		release: {
			name: moduleOptions.release?.name,
			...moduleOptions.release
		},
		moduleMetadata: moduleOptions.moduleMetadata,
		_metaOptions: { telemetry: { metaFramework: "nuxt" } },
		sourcemaps: {
			disable: moduleOptions.sourcemaps?.disable,
			upload: sourcemapsOptions.upload,
			injectDebugIds: sourcemapsOptions.injectDebugIds,
			assets: sourcemapsOptions.assets ?? void 0,
			ignore: sourcemapsOptions.ignore ?? void 0,
			sdkFilesToDeleteAfterUpload: filesToDeleteAfterUpload,
			rewriteSources: sourcemapsOptions.rewriteSources ?? normalizePath,
			resolveSourceMap: sourcemapsOptions.resolveSourceMap
		}
	};
}
/**
* Determines which files to delete after the build. If the user set `filesToDeleteAfterUpload`, we use
* that. Otherwise we only delete the source maps BugTrack generated itself, i.e. when the `sourcemap` setting
* of a side resolved to `undefined` and BugTrack enabled `'hidden'`. This covers the server maps, and the
* client maps with a builder other than Vite. BugTrack deletes them in Nitro's output directories, which are
* only known once Nitro is set up.
*
* `sourcemaps.delete: true` deletes the source maps of both sides next to the user's files, and
* `sourcemaps.delete: false` only the user's files.
* @see https://nuxt.com/docs/4.x/api/nuxt-config#sourcemap
*/
function resolveFilesToDeleteAfterUpload(moduleOptions, shouldDeleteFilesFallback) {
	const deleteOption = moduleOptions.sourcemaps?.delete;
	const fallbackFilesToDelete = require_sourceMapDeletion.getFallbackFilesToDelete(shouldDeleteFilesFallback, deleteOption);
	const shouldDeleteFilesAfterUpload = fallbackFilesToDelete.length > 0;
	const filesToDeleteAfterUpload = moduleOptions.sourcemaps?.filesToDeleteAfterUpload;
	if (deleteOption === true) {
		const files = [...fallbackFilesToDelete, ...[filesToDeleteAfterUpload ?? []].flat()];
		return files.length > 0 ? files : void 0;
	}
	if (typeof filesToDeleteAfterUpload === "undefined" && shouldDeleteFilesAfterUpload && moduleOptions.debug) console.log(`[BugTrack] Deleting the generated source maps after the upload: ${fallbackFilesToDelete.join(", ")}`);
	return filesToDeleteAfterUpload !== void 0 ? filesToDeleteAfterUpload : shouldDeleteFilesAfterUpload ? fallbackFilesToDelete : void 0;
}
/** only exported for testing  */
function changeNuxtSourceMapSettings(nuxt, bugtrackModuleOptions) {
	nuxt.options.sourcemap = nuxt.options.sourcemap ?? {
		server: void 0,
		client: void 0
	};
	let previousUserSourceMapSetting = {
		client: void 0,
		server: void 0
	};
	const nuxtSourceMap = nuxt.options.sourcemap;
	const isDebug = bugtrackModuleOptions.debug;
	const bugtrackEnabled = require_sourceMapSettings.bugtrackEnablesSourceMaps(bugtrackModuleOptions);
	if (typeof nuxtSourceMap === "string" || typeof nuxtSourceMap === "boolean" || typeof nuxtSourceMap === "undefined") switch (nuxtSourceMap) {
		case false:
			require_sourceMapSettings.warnExplicitlyDisabledSourceMap("sourcemap", isDebug);
			previousUserSourceMapSetting = {
				client: "disabled",
				server: "disabled"
			};
			break;
		case "hidden":
		case true:
			require_sourceMapSettings.logKeepEnabledSourceMapSetting(bugtrackModuleOptions, "sourcemap", nuxtSourceMap.toString());
			previousUserSourceMapSetting = {
				client: "enabled",
				server: "enabled"
			};
			break;
		case void 0:
			if (bugtrackEnabled) {
				nuxt.options.sourcemap = {
					server: "hidden",
					client: "hidden"
				};
				isDebug && require_sourceMapSettings.logBugTrackEnablesSourceMap("sourcemap.client", "hidden");
				isDebug && require_sourceMapSettings.logBugTrackEnablesSourceMap("sourcemap.server", "hidden");
			}
			previousUserSourceMapSetting = {
				client: "unset",
				server: "unset"
			};
	}
	else {
		if (nuxtSourceMap.client === false) {
			require_sourceMapSettings.warnExplicitlyDisabledSourceMap("sourcemap.client", isDebug);
			previousUserSourceMapSetting.client = "disabled";
		} else if (["hidden", true].includes(nuxtSourceMap.client)) {
			require_sourceMapSettings.logKeepEnabledSourceMapSetting(bugtrackModuleOptions, "sourcemap.client", nuxtSourceMap.client.toString());
			previousUserSourceMapSetting.client = "enabled";
		} else {
			if (bugtrackEnabled) {
				nuxt.options.sourcemap.client = "hidden";
				isDebug && require_sourceMapSettings.logBugTrackEnablesSourceMap("sourcemap.client", "hidden");
			}
			previousUserSourceMapSetting.client = "unset";
		}
		if (nuxtSourceMap.server === false) {
			require_sourceMapSettings.warnExplicitlyDisabledSourceMap("sourcemap.server", isDebug);
			previousUserSourceMapSetting.server = "disabled";
		} else if (["hidden", true].includes(nuxtSourceMap.server)) {
			require_sourceMapSettings.logKeepEnabledSourceMapSetting(bugtrackModuleOptions, "sourcemap.server", nuxtSourceMap.server.toString());
			previousUserSourceMapSetting.server = "enabled";
		} else {
			if (bugtrackEnabled) {
				nuxt.options.sourcemap.server = "hidden";
				isDebug && require_sourceMapSettings.logBugTrackEnablesSourceMap("sourcemap.server", "hidden");
			}
			previousUserSourceMapSetting.server = "unset";
		}
	}
	return previousUserSourceMapSetting;
}
/** Logs warnings about potentially conflicting source map settings.
*  Configures `sourcemapExcludeSources` and `sourcemapMinify` in Nitro to make source maps usable in BugTrack.
*
* only exported for testing
*/
function validateNitroSourceMapSettings(nuxt, nitroConfig, bugtrackModuleOptions) {
	const isDebug = bugtrackModuleOptions.debug;
	const nuxtSourceMap = require_sourceMapSettings.extractNuxtSourceMapSetting(nuxt, "server");
	require_sourceMapSettings.validateDifferentSourceMapSettings({
		nuxtSettingKey: "sourcemap.server",
		nuxtSettingValue: nuxtSourceMap,
		otherSettingKey: "nitro.sourceMap",
		otherSettingValue: nitroConfig.sourceMap
	});
	nitroConfig.rollupConfig = nitroConfig.rollupConfig || {};
	nitroConfig.rollupConfig.output = nitroConfig.rollupConfig.output || { sourcemap: void 0 };
	const nitroRollupSourceMap = nitroConfig.rollupConfig.output.sourcemap;
	if (typeof nitroRollupSourceMap !== "undefined" && [
		"hidden",
		"inline",
		true,
		false
	].includes(nitroRollupSourceMap)) require_sourceMapSettings.validateDifferentSourceMapSettings({
		nuxtSettingKey: "sourcemap.server",
		nuxtSettingValue: nuxtSourceMap,
		otherSettingKey: "nitro.rollupConfig.output.sourcemap",
		otherSettingValue: nitroRollupSourceMap
	});
	nitroConfig.rollupConfig.output.sourcemapExcludeSources = false;
	nitroConfig.experimental = {
		...nitroConfig.experimental,
		sourcemapMinify: false
	};
	if (isDebug) console.log("[BugTrack] Set `sourcemapExcludeSources: false` (`nitro.rollupConfig.output`) and `sourcemapMinify: false` (`nitro.experimental`) in the Nuxt config. Source maps will now include the actual code to be able to un-minify code snippets in BugTrack.");
}
exports.NUXT_RELEASE_RUNTIME_CONFIG_KEY = NUXT_RELEASE_RUNTIME_CONFIG_KEY;
exports.changeNuxtSourceMapSettings = changeNuxtSourceMapSettings;
exports.getPluginOptions = getPluginOptions;
exports.setupSourceMaps = setupSourceMaps;
exports.validateNitroSourceMapSettings = validateNitroSourceMapSettings;

//# sourceMappingURL=sourceMaps.js.map