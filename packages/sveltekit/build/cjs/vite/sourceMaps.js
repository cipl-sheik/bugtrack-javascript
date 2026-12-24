const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_bundler_plugins_vite = require("@bugtrack/bundler-plugins/vite");
let child_process = require("child_process");
let fs = require("fs");
let path = require("path");
const require_injectRelease = require("./injectRelease.js");
child_process = require_runtime.__toESM(child_process);
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/vite/sourceMaps.ts
const releaseName = detectBugTrackRelease();
/**
* Creates a new Vite plugin that uses the unplugin-based BugTrack Vite plugin to create
* releases and upload source maps to BugTrack.
*
* Because the unplugin-based BugTrack Vite plugin doesn't work ootb with SvelteKit,
* we need to add some additional stuff to make source maps work:
*
* - the `config` hook needs to be added to generate source maps
* - the `configResolved` hook tells us when to upload source maps.
*   We only want to upload once at the end, given that SvelteKit makes multiple builds
* - the `closeBundle` hook is used to flatten server source maps, which at the moment is necessary for SvelteKit.
*   After the maps are flattened, they're uploaded to BugTrack as in the original plugin.
*   see: https://github.com/sveltejs/kit/discussions/9608
*
* @returns the custom BugTrack Vite plugin
*/
async function makeCustomBugTrackVitePlugins(options, deps) {
	const { getAdapterOutputDir, getKitConfig } = deps;
	(0, _bugtrack_core.warnOnConflictingSourceMapOptions)(options?.sourcemaps);
	const defaultPluginOptions = {
		release: { name: releaseName },
		_metaOptions: { telemetry: { metaFramework: "sveltekit" } }
	};
	let _resolveFilesToDeleteAfterUpload;
	const filesToDeleteAfterUploadPromise = new Promise((resolve) => {
		_resolveFilesToDeleteAfterUpload = resolve;
	});
	const mergedOptions = {
		...defaultPluginOptions,
		...options,
		release: {
			...defaultPluginOptions.release,
			...options?.release
		},
		sourcemaps: {
			...options?.sourcemaps,
			filesToDeleteAfterUpload: void 0,
			sdkFilesToDeleteAfterUpload: filesToDeleteAfterUploadPromise,
			deleteSourcemapsAfterUpload: void 0,
			sdkDeleteSourceMaps: false,
			delete: void 0
		}
	};
	const { debug } = mergedOptions;
	const sourceMapsFeatures = (0, _bugtrack_core.resolveSourceMapsFeatures)(options?.sourcemaps);
	const deleteOption = options?.sourcemaps?.delete;
	const releaseToInject = mergedOptions.release.inject !== false ? mergedOptions.release.name : void 0;
	if (releaseToInject) mergedOptions.release = {
		...mergedOptions.release,
		inject: false
	};
	const bugtrackPlugins = await (0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(mergedOptions);
	const releaseInjectionPlugins = releaseToInject ? [require_injectRelease.makeReleaseInjectionPlugin({
		release: releaseToInject,
		getKitConfig,
		debug
	})] : [];
	const bugtrackMainPlugin = bugtrackPlugins.find((plugin) => plugin.name === "bugtrack-vite-plugin");
	if (!bugtrackMainPlugin) {
		debug && console.warn("@bugtrack/bundler-plugins/vite not found in bugtrackPlugins! Cannot modify plugin - returning default BugTrack Vite plugins");
		_resolveFilesToDeleteAfterUpload?.(void 0);
		return [...bugtrackPlugins, ...releaseInjectionPlugins];
	}
	const unchangedBugTrackVitePlugins = bugtrackPlugins.filter((plugin) => plugin.name !== "bugtrack-vite-plugin");
	const originalWriteBundle = bugtrackMainPlugin.writeBundle;
	const modifiedMainPlugin = {
		...bugtrackMainPlugin,
		writeBundle: void 0
	};
	let isSSRBuild = true;
	let bugtrackEnabledSourceMaps = false;
	const sourceMapSettingsPlugin = {
		name: "bugtrack-sveltekit-update-source-map-setting-plugin",
		apply: "build",
		config: async (config) => {
			const sourcemapSettingAlreadySet = typeof config.build?.sourcemap !== "undefined";
			const sourcemap = _getUpdatedSourceMapSettings(config, options);
			bugtrackEnabledSourceMaps = !sourcemapSettingAlreadySet && sourcemap === "hidden";
			return {
				...config,
				build: {
					...config.build,
					...sourcemap === void 0 ? {} : { sourcemap }
				}
			};
		}
	};
	const filesToDeleteAfterUploadConfigPlugin = {
		name: "bugtrack-sveltekit-files-to-delete-after-upload-setting-plugin",
		apply: "build",
		configResolved: async () => {
			const adapterOutputDir = await getAdapterOutputDir();
			const originalFilesToDeleteAfterUpload = options?.sourcemaps?.filesToDeleteAfterUpload;
			if (deleteOption ?? (typeof originalFilesToDeleteAfterUpload === "undefined" && bugtrackEnabledSourceMaps)) {
				const defaultFileDeletionGlob = ["./.*/**/*.map", `./${adapterOutputDir}/**/*.map`];
				debug && console.info(`[BugTrack] Deleting the generated source maps after the upload: ${defaultFileDeletionGlob.join(", ")}`);
				_resolveFilesToDeleteAfterUpload?.(Promise.resolve(originalFilesToDeleteAfterUpload).then((userGlobs) => [...defaultFileDeletionGlob, ...userGlobs === void 0 ? [] : [userGlobs].flat()]));
			} else _resolveFilesToDeleteAfterUpload?.(originalFilesToDeleteAfterUpload);
		}
	};
	let sourceMapsUploaded = false;
	const stampLogger = {
		info: () => void 0,
		warn: () => void 0,
		debug: () => void 0,
		error: (message, ...params) => {
			debug && console.error(`[Source Maps Plugin] ${message}`, ...params);
		}
	};
	const uploadSourceMaps = async () => {
		sourceMapsUploaded = true;
		const outDir = path.resolve(process.cwd(), await getAdapterOutputDir());
		debug && console.log("[Source Maps Plugin] Looking up source maps in", outDir);
		const jsFiles = getFiles(outDir).filter((file) => file.endsWith(".js"));
		debug && console.log("[Source Maps Plugin] Flattening source maps");
		const sorcery = await import("sorcery");
		for (const file of jsFiles) try {
			await sorcery.load(file).then(async (chain) => {
				if (!chain) return;
				await chain.apply();
				await chain.write();
			});
		} catch (e) {
			const isKnownError = e instanceof Error && e.message.includes("ENOENT: no such file or directory, open");
			if (debug && !isKnownError) console.error("[Source Maps Plugin] error while flattening", file, e);
		}
		if (sourceMapsFeatures.injectDebugIds && !sourceMapsFeatures.upload) await Promise.all(jsFiles.map((file) => (0, _bugtrack_bundler_plugins_core.addDebugIdToEmittedArtifacts)(file, stampLogger, options?.sourcemaps?.resolveSourceMap)));
		try {
			if (typeof originalWriteBundle === "function") await originalWriteBundle({ dir: outDir });
		} catch {
			console.warn("[Source Maps Plugin] Failed to upload source maps!");
			console.log("[Source Maps Plugin] Please make sure you specified a valid BugTrack auth token, as well as your org and project slugs.");
			console.log("[Source Maps Plugin] Further information: https://github.com/bugtrack/bugtrack-javascript/blob/develop/packages/sveltekit/README.md#uploading-source-maps");
		}
	};
	const customDebugIdUploadPlugin = {
		name: "bugtrack-sveltekit-debug-id-upload-plugin",
		apply: "build",
		enforce: "post",
		configResolved: (config) => {
			if (!config.build.ssr) isSSRBuild = false;
		},
		closeBundle: async () => {
			if (!isSSRBuild) return;
			await uploadSourceMaps();
		},
		buildApp: {
			order: "post",
			handler: async (builder) => {
				if (sourceMapsUploaded || !Object.values(builder.environments).some((environment) => environment.isBuilt)) return;
				await uploadSourceMaps();
			}
		}
	};
	return [
		modifiedMainPlugin,
		...unchangedBugTrackVitePlugins,
		...releaseInjectionPlugins,
		sourceMapSettingsPlugin,
		filesToDeleteAfterUploadConfigPlugin,
		customDebugIdUploadPlugin
	];
}
/** There are 3 ways to set up source map generation (https://github.com/bugtrack/bugtrack-j avascript/issues/13993)
*
*     1. User explicitly disabled source maps
*       - keep this setting (emit a warning that errors won't be unminified in BugTrack)
*       - We won't upload anything
*
*     2. Users enabled source map generation (true, 'hidden', 'inline').
*       - keep this setting (don't do anything - like deletion - besides uploading)
*       - with `sourcemaps.delete: true`, switch `true` to 'hidden', because the maps are deleted
*
*     3. Users didn't set source maps generation
*       - we enable 'hidden' source maps generation when BugTrack uploads the maps, or when
*         `sourcemaps.delete: false` keeps them for a manual upload. Otherwise we leave it unset
*       - delete all .map files after the upload (we emit a log about this)
*
* --> only exported for testing
*/
function _getUpdatedSourceMapSettings(viteConfig, bugtrackPluginOptions) {
	viteConfig.build = viteConfig.build || {};
	const viteSourceMap = viteConfig?.build?.sourcemap;
	let updatedSourceMapSetting = viteSourceMap;
	const settingKey = "build.sourcemap";
	const debug = bugtrackPluginOptions?.debug;
	const { injectDebugIds, upload, legacyDisable } = (0, _bugtrack_core.resolveSourceMapsFeatures)(bugtrackPluginOptions?.sourcemaps);
	const deleteOption = bugtrackPluginOptions?.sourcemaps?.delete;
	if (viteSourceMap === false) {
		updatedSourceMapSetting = viteSourceMap;
		if (debug) console.warn(`[BugTrack] Source map generation is currently disabled in your Vite configuration (\`${settingKey}: false \`). This setting is either a default setting or was explicitly set in your configuration. BugTrack won't override this setting. Without source maps, code snippets on the BugTrack Issues page will remain minified. To show unminified code, enable source maps in \`${settingKey}\` (e.g. by setting them to \`hidden\`).`);
		else console.warn("[BugTrack] Source map generation is disabled in your Vite configuration.");
	} else if (viteSourceMap === true && deleteOption === true) {
		updatedSourceMapSetting = "hidden";
		debug && console.log(`[BugTrack] Switched \`${settingKey}\` from \`true\` to \`'hidden'\` because \`sourcemaps.delete\` is set. The source maps will be removed from the build output.`);
	} else if (viteSourceMap && [
		"hidden",
		"inline",
		true
	].includes(viteSourceMap)) {
		updatedSourceMapSetting = viteSourceMap;
		debug && console.log(`[BugTrack] We discovered \`${settingKey}\` is set to \`${viteSourceMap.toString()}\`. BugTrack will keep this source map setting. This will un-minify the code snippet on the BugTrack Issue page.`);
	} else if (legacyDisable === "disable-upload" || upload && (0, _bugtrack_bundler_plugins_core.hasSourceMapUploadCredentials)(bugtrackPluginOptions) || deleteOption === false && injectDebugIds) {
		updatedSourceMapSetting = "hidden";
		debug && console.log(deleteOption === false ? `[BugTrack] Enabled source map generation in the build options with \`${settingKey}: 'hidden'\`. The source maps stay in the build output because \`sourcemaps.delete\` is \`false\`.` : `[BugTrack] Enabled source map generation in the build options with \`${settingKey}: 'hidden'\`. The source maps  will be deleted after they were uploaded to BugTrack.`);
	}
	return updatedSourceMapSetting;
}
function getFiles(dir) {
	if (!fs.existsSync(dir)) return [];
	const files = fs.readdirSync(dir, { withFileTypes: true }).map((dirent) => {
		const resFileOrDir = path.resolve(dir, dirent.name);
		return dirent.isDirectory() ? getFiles(resFileOrDir) : resFileOrDir;
	});
	return Array.prototype.concat(...files);
}
function detectBugTrackRelease() {
	let releaseFallback;
	try {
		releaseFallback = child_process.execSync("git rev-parse HEAD", {
			stdio: [
				"ignore",
				"pipe",
				"ignore"
			],
			windowsHide: true
		}).toString().trim();
	} catch {
		releaseFallback = (0, _bugtrack_core.uuid4)();
	}
	return (0, _bugtrack_node.getBugTrackRelease)() || releaseFallback;
}
exports._getUpdatedSourceMapSettings = _getUpdatedSourceMapSettings;
exports.makeCustomBugTrackVitePlugins = makeCustomBugTrackVitePlugins;

//# sourceMappingURL=sourceMaps.js.map