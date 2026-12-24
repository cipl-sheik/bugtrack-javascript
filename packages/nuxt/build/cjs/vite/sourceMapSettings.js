let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
// src/vite/sourceMapSettings.ts
/** Returns the Nuxt source map setting that applies to the given runtime. */
function extractNuxtSourceMapSetting(nuxt, runtime) {
	if (!runtime) return;
	else return typeof nuxt.options?.sourcemap === "boolean" || typeof nuxt.options?.sourcemap === "string" ? nuxt.options.sourcemap : nuxt.options?.sourcemap?.[runtime];
}
/**
* Validates that source map settings are consistent between Nuxt and Vite/Nitro configurations.
* Logs a warning if conflicting settings are detected.
*/
function validateDifferentSourceMapSettings({ nuxtSettingKey, nuxtSettingValue, otherSettingKey, otherSettingValue }) {
	if (nuxtSettingValue !== otherSettingValue) console.warn(`[BugTrack] Source map generation settings are conflicting. BugTrack uses \`${nuxtSettingKey}: ${nuxtSettingValue}\`. However, a conflicting setting was discovered (\`${otherSettingKey}: ${otherSettingValue}\`). This setting was probably explicitly set in your configuration. BugTrack won't override this setting but it may affect source maps generation and upload. Without source maps, code snippets on the BugTrack Issues page will remain minified.`);
}
/**
* Whether BugTrack turns source maps on that the user did not set: when it uploads them, or when
* `sourcemaps.delete: false` keeps them for a manual upload.
*/
function bugtrackEnablesSourceMaps(moduleOptions) {
	const { sourcemaps } = moduleOptions;
	const { injectDebugIds, upload, legacyDisable } = (0, _bugtrack_core.resolveSourceMapsFeatures)(sourcemaps);
	return legacyDisable === "disable-upload" || upload && (0, _bugtrack_bundler_plugins_core.hasSourceMapUploadCredentials)(moduleOptions) || sourcemaps?.delete === false && injectDebugIds;
}
/** Logs that the user's source map setting is kept. */
function logKeepEnabledSourceMapSetting(bugtrackNuxtModuleOptions, settingKey, settingValue) {
	if (bugtrackNuxtModuleOptions.debug) console.log(`[BugTrack] \`${settingKey}\` is enabled with \`${settingValue}\`. This will correctly un-minify the code snippet on the BugTrack Issue Details page.`);
}
/** Warns that the user turned source maps off. */
function warnExplicitlyDisabledSourceMap(settingKey, isDebug) {
	if (isDebug) console.warn(`[BugTrack] Source map generation is currently disabled in your Vite configuration (\`${settingKey}: false \`). This setting is either a default setting or was explicitly set in your configuration. BugTrack won't override this setting. Without source maps, code snippets on the BugTrack Issues page will remain minified. To show unminified code, enable source maps in \`${settingKey}\` (e.g. by setting them to \`hidden\`).`);
	else console.warn(`[BugTrack] Source map generation (\`${settingKey}\`) is disabled in your Vite configuration.`);
}
/** Logs that BugTrack turned source maps on. */
function logBugTrackEnablesSourceMap(settingKey, settingValue) {
	console.log(`[BugTrack] Enabled source map generation in the build options with \`${settingKey}: ${settingValue}\`.`);
}
exports.bugtrackEnablesSourceMaps = bugtrackEnablesSourceMaps;
exports.extractNuxtSourceMapSetting = extractNuxtSourceMapSetting;
exports.logBugTrackEnablesSourceMap = logBugTrackEnablesSourceMap;
exports.logKeepEnabledSourceMapSetting = logKeepEnabledSourceMapSetting;
exports.validateDifferentSourceMapSettings = validateDifferentSourceMapSettings;
exports.warnExplicitlyDisabledSourceMap = warnExplicitlyDisabledSourceMap;

//# sourceMappingURL=sourceMapSettings.js.map