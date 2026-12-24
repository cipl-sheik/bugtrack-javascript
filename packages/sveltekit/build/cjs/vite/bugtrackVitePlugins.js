const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_bundler_plugins_vite = require("@bugtrack/bundler-plugins/vite");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils_orchestrion_vite = require("@bugtrack/server-utils/orchestrion/vite");
let fs = require("fs");
let path = require("path");
const require_autoInstrument = require("./autoInstrument.js");
const require_detectAdapter = require("./detectAdapter.js");
const require_injectGlobalValues = require("./injectGlobalValues.js");
const require_kitConfig = require("./kitConfig.js");
const require_sourceMaps = require("./sourceMaps.js");
const require_svelteConfig = require("./svelteConfig.js");
const require_tunnelBasePath = require("./tunnelBasePath.js");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/vite/bugtrackVitePlugins.ts
const DEFAULT_PLUGIN_OPTIONS = {
	autoUploadSourceMaps: true,
	debug: false
};
/**
* Vite Plugins for the BugTrack SvelteKit SDK, taking care of creating
* BugTrack releases and uploading source maps to BugTrack.
*
* BugTrack adds a few additional properties to your Vite config.
* Make sure, it is registered before the SvelteKit plugin.
*/
async function bugtrackSvelteKit(options = {}) {
	(0, _bugtrack_core.warnOnRemovedBuildOptions)(options, ["unstable_bugtrackVitePluginOptions"]);
	const kitConfigResolver = require_kitConfig.createKitConfigResolver();
	const getKitConfig = kitConfigResolver.get;
	let adapterPromise;
	const getAdapter = () => adapterPromise ?? (adapterPromise = (async () => options.adapter || require_detectAdapter.detectAdapter(await getKitConfig(), options.debug))());
	let adapterOutputDirPromise;
	const getAdapterOutputDirOnce = () => adapterOutputDirPromise ?? (adapterOutputDirPromise = (async () => require_svelteConfig.getAdapterOutputDir(await getKitConfig(), await getAdapter()))());
	const mergedOptions = {
		...DEFAULT_PLUGIN_OPTIONS,
		...options
	};
	const bugtrackPlugins = [
		kitConfigResolver.plugin,
		makeBrowserTracingVariantResolverPlugin(),
		makeOpenTelemetryApiResolverPlugin(),
		require_tunnelBasePath.makeTunnelBasePathPlugin(getKitConfig)
	];
	const autoInstrumentationPlugin = require_autoInstrument.makeAutoInstrumentationPlugin({
		...(0, _bugtrack_bundler_plugins_core.resolveAutoInstrument)(options.autoInstrument, {
			load: true,
			serverLoad: true
		}),
		debug: options.debug || false,
		getKitConfig
	});
	if (autoInstrumentationPlugin) bugtrackPlugins.push(autoInstrumentationPlugin);
	bugtrackPlugins.push((0, _bugtrack_server_utils_orchestrion_vite.bugtrackOrchestrionPlugin)({ buildTimeInstrumentation: mergedOptions.buildTimeInstrumentation }), makeBuildFlagPlugin());
	const bugtrackVitePluginsOptions = generateVitePluginOptions(mergedOptions);
	const vercelCronsJson = mergedOptions._experimental?.vercelCronsMonitoring ? (0, _bugtrack_bundler_plugins_core.readVercelCronsJson)(process.cwd()) : void 0;
	if (mergedOptions.autoUploadSourceMaps || vercelCronsJson) bugtrackPlugins.push(require_injectGlobalValues.makeGlobalValuesInjectionPlugin({
		getKitConfig,
		getAdapterOutputDir: mergedOptions.autoUploadSourceMaps ? getAdapterOutputDirOnce : void 0,
		vercelCronsJson,
		debug: mergedOptions.debug
	}));
	if (bugtrackVitePluginsOptions) {
		const bugtrackVitePlugins = await require_sourceMaps.makeCustomBugTrackVitePlugins(bugtrackVitePluginsOptions, {
			getAdapterOutputDir: getAdapterOutputDirOnce,
			getKitConfig
		});
		bugtrackPlugins.push(...bugtrackVitePlugins);
	} else if (process.env.NODE_ENV !== "development") bugtrackPlugins.push(...(0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)((0, _bugtrack_bundler_plugins_core.getDisabledSourcemapsOptions)({ debug: mergedOptions.debug })));
	return bugtrackPlugins;
}
/**
* Flags `vite build` so `bugtrackHandle` can skip trace meta tags on pages SvelteKit renders at build time
* (prerendered and adapter fallback pages). Kit renders them in workers that inherit `process.env`, so the
* flag must stay set until the adapter ran. Afterwards we remove it again, so it doesn't leak into e.g. a
* server started in the same process after a programmatic build.
*
* When that point is reached depends on the Kit version:
* - Kit 2 renders from the SSR build's `writeBundle` and `closeBundle` hooks. In between, it runs a nested
*   client build, whose `closeBundle` fires before any page was rendered.
* - Kit 3 builds all environments via Vite's app builder and renders from `buildApp` hooks afterwards.
*   Every `closeBundle` fires before that.
*/
function makeBuildFlagPlugin() {
	let usesAppBuilder = false;
	let isServerBuild = false;
	let isWatchMode = false;
	const clearFlag = () => {
		delete process.env._BUGTRACK_SVELTEKIT_BUILDING;
	};
	return {
		name: "bugtrack-sveltekit-build-flag",
		apply: "build",
		enforce: "post",
		config() {
			process.env._BUGTRACK_SVELTEKIT_BUILDING = "true";
		},
		configResolved(config) {
			usesAppBuilder = !!config.builder;
			isServerBuild = !!config.build.ssr;
			isWatchMode = !!config.build.watch;
		},
		closeBundle: {
			order: "post",
			sequential: true,
			handler() {
				if (!usesAppBuilder && isServerBuild && !isWatchMode) clearFlag();
			}
		},
		buildApp: {
			order: "post",
			handler: async () => {
				if (usesAppBuilder && !isWatchMode) clearFlag();
			}
		}
	};
}
const BROWSER_TRACING_VARIANT_ID = "@bugtrack/sveltekit/browser-tracing-variant";
/**
* Redirects the browser-tracing variant import to the Svelte 4 (`$app/stores`) or Svelte 5
* (`$app/state`) variant per installed SvelteKit version, so only the matching one is bundled and
* instrumentation runs eagerly (no dynamic import).
*/
function makeBrowserTracingVariantResolverPlugin() {
	return {
		name: "bugtrack-sveltekit-browser-tracing-variant",
		enforce: "pre",
		config(_config, { command }) {
			if (command === "serve") return { optimizeDeps: { exclude: ["@bugtrack/sveltekit"] } };
		},
		async resolveId(id) {
			if (id !== BROWSER_TRACING_VARIANT_ID) return null;
			const variantModule = await isSvelteKit3((id) => this.resolve(id, void 0, { skipSelf: true })) ? "svelte5BrowserTracing" : "svelte4BrowserTracing";
			const sdkEntry = await this.resolve("@bugtrack/sveltekit", void 0, { skipSelf: true });
			if (!sdkEntry) return null;
			return path.join(path.dirname(sdkEntry.id), "client", `${variantModule}.js`);
		}
	};
}
const OTEL_API_ID = "@opentelemetry/api";
const OTEL_API_REEXPORT_ID = "@bugtrack/sveltekit/opentelemetry-api";
const OTEL_API_REEXPORT_FILE_REGEX = /[\\/]opentelemetryApi\.js$/;
/**
* SvelteKit 3 externalizes `@opentelemetry/api` in server builds, so its runtime imports it at runtime
* from the app root. That only resolves if the app depends on it directly: under pnpm (or Yarn PnP),
* the copy installed through `@bugtrack/sveltekit` isn't reachable, and Kit fails every request once
* `tracing.server` is enabled.
*
* We redirect the import to our re-export instead, which resolves because the app always depends on
* `@bugtrack/sveltekit` directly. It stays external, so the Kit runtime and `instrumentation.server.js`
* still share a single module instance, which is why Kit externalizes it in the first place.
*/
function makeOpenTelemetryApiResolverPlugin() {
	let isKit3Promise;
	return {
		name: "bugtrack-sveltekit-opentelemetry-api",
		enforce: "pre",
		apply: "build",
		async resolveId(id, importer, options) {
			if (id !== OTEL_API_ID || !options?.ssr || importer && OTEL_API_REEXPORT_FILE_REGEX.test(importer)) return null;
			isKit3Promise ?? (isKit3Promise = isSvelteKit3((id) => this.resolve(id, void 0, { skipSelf: true })));
			if (!await isKit3Promise) return null;
			const { noExternal, external } = this.environment.config.resolve;
			if (noExternal === true && external !== true && !external.includes(OTEL_API_ID)) return this.resolve(OTEL_API_REEXPORT_ID, void 0, {
				...options,
				skipSelf: true
			});
			return {
				id: OTEL_API_REEXPORT_ID,
				external: true
			};
		}
	};
}
/**
* Whether to use the SvelteKit 3 (`$app/state`) variant, from the installed `@sveltejs/kit` version
* (resolved via the bundler, not `process.cwd()`).
*
* If the Kit version can't be read, fall back to the Svelte major and warn (never throw): Svelte < 5
* can't be Kit 3 (use `$app/stores`); on Svelte 5 use `$app/state`, which works on both Kit 2.12+ and
* Kit 3 — the safe direction, since `$app/stores` hard-breaks on Kit 3.
*/
async function isSvelteKit3(resolve) {
	const kitMajor = await readPackageMajor(resolve, "@sveltejs/kit/package.json");
	if (kitMajor !== void 0) return kitMajor >= 3;
	const svelteMajor = await readPackageMajor(resolve, "svelte/package.json");
	const useKit3Variant = svelteMajor === void 0 || svelteMajor >= 5;
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn(`[@bugtrack/sveltekit] Couldn't read the installed \`@sveltejs/kit\` version to set up browser tracing; falling back to the Svelte ${svelteMajor ?? "?"} based variant (${useKit3Variant ? "`$app/state`" : "`$app/stores`"}). If browser tracing misbehaves, please report this to the BugTrack SDK team.`);
	});
	return useKit3Variant;
}
async function readPackageMajor(resolve, packageJsonId) {
	try {
		const resolved = await resolve(packageJsonId);
		if (resolved) {
			const { version } = JSON.parse(fs.readFileSync(resolved.id, "utf8"));
			const major = parseInt(version.split(".")[0] || "", 10);
			if (!Number.isNaN(major)) return major;
		}
	} catch {}
}
/**
* This function creates the options for the custom BugTrack Vite plugin.
* The options are derived from the BugTrack SvelteKit plugin options.
*
* only exported for testing
*/
function generateVitePluginOptions(svelteKitPluginOptions) {
	let bugtrackVitePluginsOptions = null;
	if (svelteKitPluginOptions.bundleSizeOptimizations) bugtrackVitePluginsOptions = { bundleSizeOptimizations: { ...svelteKitPluginOptions.bundleSizeOptimizations } };
	if (svelteKitPluginOptions.autoUploadSourceMaps && process.env.NODE_ENV !== "development") {
		const { autoUploadSourceMaps: _filtered1, adapter: _filtered3, bugtrackUrl, ...newSvelteKitPluginOptions } = svelteKitPluginOptions;
		bugtrackVitePluginsOptions = {
			...bugtrackVitePluginsOptions ? bugtrackVitePluginsOptions : {},
			...newSvelteKitPluginOptions,
			url: bugtrackUrl,
			debug: svelteKitPluginOptions.debug
		};
		if (svelteKitPluginOptions.sourcemaps) bugtrackVitePluginsOptions.sourcemaps = { ...svelteKitPluginOptions.sourcemaps };
		if (svelteKitPluginOptions.release) bugtrackVitePluginsOptions.release = { ...svelteKitPluginOptions.release };
	} else if (bugtrackVitePluginsOptions) bugtrackVitePluginsOptions.sourcemaps = {
		upload: false,
		injectDebugIds: false
	};
	return bugtrackVitePluginsOptions;
}
exports.bugtrackSvelteKit = bugtrackSvelteKit;
exports.generateVitePluginOptions = generateVitePluginOptions;

//# sourceMappingURL=bugtrackVitePlugins.js.map