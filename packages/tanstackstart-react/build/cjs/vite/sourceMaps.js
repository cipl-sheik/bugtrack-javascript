const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_bundler_plugins_vite = require("@bugtrack/bundler-plugins/vite");
let node_path = require("node:path");
const require_nitroSourceMaps = require("./nitroSourceMaps.js");
const require_bugtrackEnablesSourceMaps = require("./bugtrackEnablesSourceMaps.js");
node_path = require_runtime.__toESM(node_path);
// src/vite/sourceMaps.ts
/** TanStack Router and Start split route files into virtual modules, e.g. `index.tsx?tss-serverfn-split`. */
const TANSTACK_SPLIT_QUERY_REGEX = /\?ts[rs]-[^/]*$/;
/** Sources such as `virtual:#nitro/runtime` are no file paths. Two letters at least, so drive letters, like `C:`, are not matched by the regex. */
const SCHEME_REGEX = /^[a-z][a-z\d+.-]+:/i;
/**
* Makes source paths relative to the project root and removes TanStack's split queries, so that client and server
* frames show the path of the source file, such as `src/routes/index.tsx`.
*
* Paths in a source map are relative to the map's directory, which the default hook ignores.
*
* @internal Only exported for testing.
*/
function rewriteTanstackStartSource(source, _map, context) {
	const sourcePath = source.replace(TANSTACK_SPLIT_QUERY_REGEX, "");
	if (SCHEME_REGEX.test(sourcePath)) return sourcePath;
	const absolutePath = node_path.resolve(context?.mapDir ?? process.cwd(), sourcePath);
	return node_path.relative(process.cwd(), absolutePath).split(node_path.sep).join("/");
}
function createSourceMapState() {
	return {
		sdkEnabledSourceMaps: false,
		sdkEnabledNitroSourceMaps: false
	};
}
/**
* Whether the SDK turned on the source maps that the bundler plugin decides on. The plugin passes the name of an
* environment with its own `build.sourcemap`, and `undefined` for the top-level setting. With `nitro/vite`, the `ssr`
* service has its own setting too: Nitro reads its maps after the build, so they stay.
*/
function hasSdkEnabledSourceMaps(state, environment) {
	if (environment === void 0) return state.sdkEnabledSourceMaps;
	return environment === "nitro" && state.sdkEnabledNitroSourceMaps;
}
/**
* A BugTrack plugin for adding the @bugtrack/bundler-plugins/vite to automatically upload source maps to BugTrack.
*/
function makeAddBugTrackVitePlugin(options, state = createSourceMapState()) {
	const { applicationKey, authToken, autoInstrument, bundleSizeOptimizations, debug, errorHandler, headers, moduleMetadata, org, project, release, bugtrackUrl, silent, sourcemaps, telemetry, reactComponentAnnotation } = options;
	const bugtrackPlugins = (0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)({
		applicationKey,
		authToken: authToken ?? process.env.BUGTRACK_AUTH_TOKEN,
		autoInstrument,
		bundleSizeOptimizations: bundleSizeOptimizations ?? void 0,
		debug: debug ?? false,
		errorHandler,
		headers,
		moduleMetadata,
		org: org ?? process.env.BUGTRACK_ORG,
		project: project ?? process.env.BUGTRACK_PROJECT,
		release,
		silent,
		sourcemaps: {
			assets: sourcemaps?.assets,
			disable: sourcemaps?.disable,
			upload: sourcemaps?.upload,
			injectDebugIds: sourcemaps?.injectDebugIds,
			delete: sourcemaps?.delete,
			ignore: sourcemaps?.ignore,
			rewriteSources: sourcemaps?.rewriteSources ?? rewriteTanstackStartSource,
			resolveSourceMap: sourcemaps?.resolveSourceMap,
			filesToDeleteAfterUpload: sourcemaps?.filesToDeleteAfterUpload,
			sdkDeleteSourceMaps: sourcemaps?.delete === void 0 && sourcemaps?.filesToDeleteAfterUpload === void 0 ? (environment) => hasSdkEnabledSourceMaps(state, environment) || void 0 : void 0
		},
		reactComponentAnnotation: {
			enabled: reactComponentAnnotation?.enabled ?? void 0,
			ignoredComponents: reactComponentAnnotation?.ignoredComponents ?? void 0
		},
		telemetry: telemetry ?? true,
		url: bugtrackUrl,
		_metaOptions: { telemetry: { metaFramework: "tanstackstart-react" } }
	});
	for (const plugin of bugtrackPlugins) plugin.api?.skipEnvironment(require_nitroSourceMaps.isNitroService);
	return bugtrackPlugins.filter((plugin) => plugin.name !== "bugtrack-vite-transform");
}
/**
* A BugTrack plugin for TanStack Start React to enable "hidden" source maps if they are unset.
*/
function makeEnableSourceMapsVitePlugin(options, state = createSourceMapState()) {
	return [{
		name: "bugtrack-tanstackstart-react-source-maps",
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
*     2. Users enabled source map generation (true, 'hidden', 'inline') or set `build.rolldownOptions.output.sourcemap`.
*       - keep this setting (don't do anything - like deletion - besides uploading)
*
*     3. Users didn't set source maps generation
*       - we enable 'hidden' source maps generation when BugTrack can upload them, or when `sourcemaps.delete: false`
*         keeps them for a manual upload
*       - without `sourcemaps.delete` we pass `sdkDeleteSourceMaps: true`, so the bundler plugin removes
*         these .map files from the build output
*
* @internal Only exported for testing.
*/
function getUpdatedSourceMapSettings(viteConfig, bugtrackPluginOptions) {
	viteConfig.build = viteConfig.build || {};
	const viteUserSourceMapSetting = viteConfig.build?.sourcemap;
	const settingKey = "vite.build.sourcemap";
	const debug = bugtrackPluginOptions?.debug;
	if (viteUserSourceMapSetting === false) {
		if (debug) console.warn(`[BugTrack] Source map generation is currently disabled in your TanStack Start configuration (\`${settingKey}: false\`). BugTrack won't override this setting. Without source maps, code snippets on the BugTrack Issues page will remain minified.`);
		else console.warn("[BugTrack] Source map generation is disabled in your TanStack Start configuration.");
		return viteUserSourceMapSetting;
	} else if (viteUserSourceMapSetting && [
		"hidden",
		"inline",
		true
	].includes(viteUserSourceMapSetting)) {
		if (debug) console.log(`[BugTrack] We discovered \`${settingKey}\` is set to \`${viteUserSourceMapSetting.toString()}\`. BugTrack will keep this source map setting.`);
		return viteUserSourceMapSetting;
	} else if (require_nitroSourceMaps.hasOutputSourceMapSetting(viteConfig.build)) {
		if (debug) console.log("[BugTrack] We discovered `vite.build.rolldownOptions.output.sourcemap`, which overrides `vite.build.sourcemap`. BugTrack will keep this source map setting.");
		return;
	}
	if (!require_bugtrackEnablesSourceMaps.bugtrackEnablesSourceMaps(bugtrackPluginOptions ?? {})) return;
	if (debug) console.log(`[BugTrack] Enabled source map generation in the build options with \`${settingKey}: 'hidden'\`. The source maps will be ${bugtrackPluginOptions?.sourcemaps?.delete === false ? "kept in" : "removed from"} the build output.`);
	return "hidden";
}
exports.createSourceMapState = createSourceMapState;
exports.getUpdatedSourceMapSettings = getUpdatedSourceMapSettings;
exports.makeAddBugTrackVitePlugin = makeAddBugTrackVitePlugin;
exports.makeEnableSourceMapsVitePlugin = makeEnableSourceMapsVitePlugin;
exports.rewriteTanstackStartSource = rewriteTanstackStartSource;

//# sourceMappingURL=sourceMaps.js.map