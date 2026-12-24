let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
// src/integration/sourceMaps.ts
/** There are 3 ways to set up source map generation (https://github.com/bugtrack/bugtrack-javascript/issues/13993)
*
*     1. User explicitly disabled source maps
*       - keep this setting (emit a warning that errors won't be unminified in BugTrack)
*       - We won't upload anything
*
*     2. Users enabled source map generation (true, 'hidden', 'inline') or set `sourcemap` in the output options.
*       - keep this setting (don't do anything - like deletion - besides uploading)
*
*     3. Users didn't set source maps generation
*       - we enable 'hidden' source maps generation when BugTrack can upload the maps, or when
*         `sourcemaps.delete: false` keeps them for a manual upload. Otherwise we leave it unset
*       - we remove the maps from the build output, except in a Cloudflare `_worker.js` folder and
*         with `sourcemaps.delete: false`
*
* --> only exported for testing
*/
function _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger) {
	let previousUserSourceMapSetting = void 0;
	astroConfig.build = astroConfig.build || {};
	const viteSourceMap = astroConfig?.vite?.build?.sourcemap;
	const outputSourceMapSettings = getOutputSourceMapSettings(astroConfig?.vite?.build);
	let updatedSourceMapSetting = viteSourceMap;
	const settingKey = "vite.build.sourcemap";
	const debug = bugtrackOptions?.debug;
	if (viteSourceMap === false) {
		previousUserSourceMapSetting = "disabled";
		updatedSourceMapSetting = viteSourceMap;
		if (debug) logger.warn(`Source map generation is currently disabled in your Astro configuration (\`${settingKey}: false\`). This setting is either a default setting or was explicitly set in your configuration. BugTrack won't override this setting. Without source maps, code snippets on the BugTrack Issues page will remain minified. To show unminified code, enable source maps in \`${settingKey}\` (e.g. by setting them to \`hidden\`).`);
		else logger.warn("Source map generation is disabled in your Astro configuration.");
	} else if (viteSourceMap && [
		"hidden",
		"inline",
		true
	].includes(viteSourceMap)) {
		previousUserSourceMapSetting = "enabled";
		updatedSourceMapSetting = viteSourceMap;
		debug && logger.info(`We discovered \`${settingKey}\` is set to \`${viteSourceMap.toString()}\`. BugTrack will keep this source map setting. This will un-minify the code snippet on the BugTrack Issue page.`);
	} else if (outputSourceMapSettings.length > 0) {
		previousUserSourceMapSetting = outputSourceMapSettings.every((setting) => setting === false) ? "disabled" : "enabled";
		updatedSourceMapSetting = void 0;
		debug && logger.info(`We discovered \`sourcemap\` in the output options of \`vite.build\`, which overrides \`${settingKey}\`. BugTrack will keep this source map setting.`);
	} else {
		previousUserSourceMapSetting = "unset";
		updatedSourceMapSetting = void 0;
		const sourcemaps = bugtrackOptions?.sourcemaps;
		const { injectDebugIds, upload, legacyDisable } = (0, _bugtrack_core.resolveSourceMapsFeatures)(sourcemaps);
		if (upload && (0, _bugtrack_bundler_plugins_core.hasSourceMapUploadCredentials)(bugtrackOptions) || legacyDisable === "disable-upload" || sourcemaps?.delete === false && injectDebugIds) {
			updatedSourceMapSetting = "hidden";
			debug && logger.info(sourcemaps?.delete === false ? `Enabled source map generation in the build options with \`${settingKey}: 'hidden'\`. The source maps stay in the build output.` : `Enabled source map generation in the build options with \`${settingKey}: 'hidden'\`. The source maps will be deleted after they were uploaded to BugTrack.`);
		}
	}
	return {
		previousUserSourceMapSetting,
		updatedSourceMapSetting
	};
}
/**
* Whether the user set `build.sourcemap` for the given Vite environment.
* Astro copies the top-level setting into the `client` environment, so
* the bundler plugin also passes that name when the user set nothing there.
*/
function hasEnvironmentSourceMapSetting(astroConfig, environment) {
	if (environment === void 0) return false;
	return astroConfig.vite?.environments?.[environment]?.build?.sourcemap !== void 0;
}
/**
* The `sourcemap` settings of the bundler outputs, which override
* `vite.build.sourcemap`. Vite 8 reads both options.
*/
function getOutputSourceMapSettings(build) {
	return [build?.rolldownOptions?.output ?? [], build?.rollupOptions?.output ?? []].flat().map((output) => output.sourcemap).filter((setting) => setting !== void 0);
}
exports._getUpdatedSourceMapSettings = _getUpdatedSourceMapSettings;
exports.hasEnvironmentSourceMapSetting = hasEnvironmentSourceMapSetting;

//# sourceMappingURL=sourceMaps.js.map