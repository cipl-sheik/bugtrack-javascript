const require_runtime = require("../../_virtual/core/_rolldown/runtime.js");
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let fs = require("fs");
let path = require("path");
const require_buildLogger = require("../buildLogger.js");
const require_createRouteManifest = require("../manifest/createRouteManifest.js");
const require_util = require("../util.js");
const require_buildTime = require("./buildTime.js");
const require_tunnel = require("./tunnel.js");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/config/withBugTrackConfig/getFinalConfigObjectUtils.ts
let showedExportModeTunnelWarning = false;
let showedDeprecatedTunnelRouteWarning = false;
let showedExperimentalBuildModeWarning = false;
const MISSING_INSTRUMENTATION_FILE_WARNING_SHOWN = "__BUGTRACK_MISSING_INSTRUMENTATION_FILE_WARNING_SHOWN__";
/**
* Sets `experimental.turbopackPluginRuntimeStrategy` to `'workerThreads'` for Turbopack builds on Bun.
*
* With the default `'childProcesses'`, Next.js runs Turbopack loaders in `node` processes and puts `process.execArgv`
* into their `NODE_OPTIONS`. On Bun, `execArgv` contains `--bun`, which Node.js does not accept, so the build fails or
* hangs. `withBugTrackConfig` always adds loaders.
*
* `next dev` keeps the Next.js default. With worker threads, the loaders run in the dev server process, and Bun caches
* that `.next/dev` has no `node_modules` folder. The server then cannot load the externals that Turbopack links into
* `.next/dev/node_modules` later.
*/
function maybeSetTurbopackPluginRuntimeStrategyOption(incomingUserNextConfigObject, nextJsVersion, isTurbopack, silent) {
	var _incomingUserNextConf;
	if (!process.versions.bun || !isTurbopack || !nextJsVersion || process.env.NODE_ENV === "development") return;
	const { major, minor } = (0, _bugtrack_core.parseSemver)(nextJsVersion);
	if (major === void 0 || minor === void 0 || major < 16 || major === 16 && minor < 2) return;
	if (incomingUserNextConfigObject.experimental?.turbopackPluginRuntimeStrategy === "childProcesses") {
		require_buildLogger.getBuildLogger(silent).warn("[@bugtrack/nextjs] `experimental.turbopackPluginRuntimeStrategy` is set to `childProcesses`. Turbopack builds on Bun fail or hang with this strategy. Remove the option, or set it to `workerThreads`.");
		return;
	}
	incomingUserNextConfigObject.experimental = incomingUserNextConfigObject.experimental || {};
	(_incomingUserNextConf = incomingUserNextConfigObject.experimental).turbopackPluginRuntimeStrategy ?? (_incomingUserNextConf.turbopackPluginRuntimeStrategy = "workerThreads");
}
/**
* Resolves the BugTrack release name to use for build-time behavior.
*
* Note: if `release.create === false`, we avoid falling back to git to preserve build determinism.
*/
function resolveReleaseName(userBugTrackOptions) {
	return userBugTrackOptions.release?.create !== false ? userBugTrackOptions.release?.name ?? (0, _bugtrack_node.getBugTrackRelease)() ?? require_buildTime.getGitRevision() : userBugTrackOptions.release?.name;
}
/**
* Sets up the route of the managed tunnel on Vercel. A `tunnelRoute` turns on the managed tunnel at its path, or at
* the path derived from the DSN for `true`, which the client, server and edge SDKs read from the injected values.
*
* Note: this mutates `incomingUserNextConfigObject`.
*/
function maybeSetUpTunnelRouteRewriteRules(incomingUserNextConfigObject, userBugTrackOptions) {
	const tunnelRoute = userBugTrackOptions.tunnelRoute;
	if (tunnelRoute !== void 0 && !showedDeprecatedTunnelRouteWarning) {
		showedDeprecatedTunnelRouteWarning = true;
		require_buildLogger.getBuildLogger(userBugTrackOptions.silent).warn("[@bugtrack/nextjs] The `tunnelRoute` option is deprecated. Set `tunnel: true` in the browser `BugTrack.init` and add `serveTunnelIntegration()` to the server `BugTrack.init` instead.");
	}
	if (tunnelRoute === false || tunnelRoute === "") return;
	if (tunnelRoute && incomingUserNextConfigObject.output === "export" && !showedExportModeTunnelWarning) {
		showedExportModeTunnelWarning = true;
		require_buildLogger.getBuildLogger(userBugTrackOptions.silent).warn("[@bugtrack/nextjs] The BugTrack Next.js SDK `tunnelRoute` option will not work in combination with Next.js static exports. The `tunnelRoute` option uses server-side features that cannot be accessed in export mode. If you still want to tunnel BugTrack events, set up your own tunnel: https://docs.bugtrack.io/platforms/javascript/troubleshooting/#using-the-tunnel-option");
	}
	require_tunnel.setUpManagedTunnelVercelRoute(incomingUserNextConfigObject);
}
/**
* Handles Next's experimental build-mode warning/early return behavior.
*
* @returns `true` if BugTrack config processing should be skipped for the current process invocation
*/
function shouldReturnEarlyInExperimentalBuildMode(silent) {
	if (!process.argv.includes("--experimental-build-mode")) return false;
	if (!showedExperimentalBuildModeWarning) {
		showedExperimentalBuildModeWarning = true;
		require_buildLogger.getBuildLogger(silent).warn("[@bugtrack/nextjs] The BugTrack Next.js SDK does not currently fully support next build --experimental-build-mode");
	}
	return process.argv.includes("generate");
}
/**
* Creates the route manifest used for client-side route name normalization, unless disabled.
*/
function maybeCreateRouteManifest(incomingUserNextConfigObject, userBugTrackOptions) {
	if (userBugTrackOptions.routeManifestInjection === false) return;
	return filterRouteManifest(require_createRouteManifest.createRouteManifest({
		basePath: incomingUserNextConfigObject.basePath,
		pageExtensions: incomingUserNextConfigObject.pageExtensions,
		localeParamNames: userBugTrackOptions.routeManifestInjection?.localeParamNames,
		silent: userBugTrackOptions.silent
	}), userBugTrackOptions.routeManifestInjection?.exclude);
}
/**
* Filters routes from the manifest based on the exclude filter.
* (Exported only for testing)
*/
function filterRouteManifest(manifest, excludeFilter) {
	if (!excludeFilter) return manifest;
	const shouldExclude = (route) => {
		if (typeof excludeFilter === "function") return excludeFilter(route);
		return excludeFilter.some((pattern) => (0, _bugtrack_core.isMatchingPattern)(route, pattern));
	};
	return {
		staticRoutes: manifest.staticRoutes.filter((r) => !shouldExclude(r.path)),
		dynamicRoutes: manifest.dynamicRoutes.filter((r) => !shouldExclude(r.path))
	};
}
/**
* Adds `experimental.clientTraceMetadata` for supported Next.js versions.
*/
function maybeSetClientTraceMetadataOption(incomingUserNextConfigObject, nextJsVersion, silent) {
	if (nextJsVersion) {
		const { major, minor } = (0, _bugtrack_core.parseSemver)(nextJsVersion);
		if (major !== void 0 && minor !== void 0 && (major >= 15 || major === 14 && minor >= 3)) {
			incomingUserNextConfigObject.experimental = incomingUserNextConfigObject.experimental || {};
			incomingUserNextConfigObject.experimental.clientTraceMetadata = [
				"baggage",
				"bugtrack-trace",
				_bugtrack_core._INTERNAL_CACHE_ORIGIN_META_TAG_NAME,
				_bugtrack_core._INTERNAL_RENDER_START_META_TAG_NAME,
				...incomingUserNextConfigObject.experimental?.clientTraceMetadata || []
			];
		}
	} else require_buildLogger.getBuildLogger(silent).log("[@bugtrack/nextjs] The BugTrack SDK was not able to determine your Next.js version. If you are using Next.js version 15 or greater, please add `experimental.clientTraceMetadata: ['bugtrack-trace', 'baggage', 'bugtrack-cache-origin', 'bugtrack-render-start']` to your Next.js config to enable pageload tracing for App Router.");
}
/**
* Ensures Next.js' `experimental.instrumentationHook` is set for versions which require it.
*/
function maybeSetInstrumentationHookOption(incomingUserNextConfigObject, nextJsVersion, silent) {
	const logger = require_buildLogger.getBuildLogger(silent);
	if (nextJsVersion && require_util.requiresInstrumentationHook(nextJsVersion)) {
		if (incomingUserNextConfigObject.experimental?.instrumentationHook === false) logger.warn("[@bugtrack/nextjs] You turned off the `experimental.instrumentationHook` option. Note that BugTrack will not be initialized if you did not set it up inside `instrumentation.(js|ts)`.");
		incomingUserNextConfigObject.experimental = {
			instrumentationHook: true,
			...incomingUserNextConfigObject.experimental
		};
		return;
	}
	if (nextJsVersion) return;
	if (incomingUserNextConfigObject.experimental && "instrumentationHook" in incomingUserNextConfigObject.experimental) {
		if (incomingUserNextConfigObject.experimental.instrumentationHook === false) logger.warn("[@bugtrack/nextjs] You set `experimental.instrumentationHook` to `false`. If you are using Next.js version 15 or greater, you can remove that option. If you are using Next.js version 14 or lower, you need to set `experimental.instrumentationHook` in your `next.config.(js|mjs)` to `true` for the SDK to be properly initialized in combination with `instrumentation.(js|ts)`.");
	} else {
		logger.log("[@bugtrack/nextjs] The BugTrack SDK was not able to determine your Next.js version. If you are using Next.js version 15 or greater, Next.js will probably show you a warning about the `experimental.instrumentationHook` being set. To silence Next.js' warning, explicitly set the `experimental.instrumentationHook` option in your `next.config.(js|mjs|ts)` to `undefined`. If you are on Next.js version 14 or lower, you can silence this particular warning by explicitly setting the `experimental.instrumentationHook` option in your `next.config.(js|mjs)` to `true`.");
		incomingUserNextConfigObject.experimental = {
			instrumentationHook: true,
			...incomingUserNextConfigObject.experimental
		};
	}
}
/**
* Warns if the project has an `instrumentation-client` file but doesn't export `onRouterTransitionStart`.
*/
function warnIfMissingOnRouterTransitionStartHook(userBugTrackOptions) {
	const instrumentationClientFileContents = require_buildTime.getInstrumentationClientFileContents();
	if (instrumentationClientFileContents !== void 0 && !instrumentationClientFileContents.includes("onRouterTransitionStart") && !userBugTrackOptions.suppressOnRouterTransitionStartWarning) require_buildLogger.getBuildLogger(userBugTrackOptions.silent).warn("[@bugtrack/nextjs] ACTION REQUIRED: To instrument navigations, the BugTrack SDK requires you to export an `onRouterTransitionStart` hook from your `instrumentation-client.(js|ts)` file. You can do so by adding `export const onRouterTransitionStart = BugTrack.captureRouterTransitionStart;` to the file.");
}
/**
* Warns if there is no `instrumentation` file next to the `app` or `pages` directory.
* `next build` only looks there, even though dev and Turbopack also find the file in other places.
*/
function warnIfMissingInstrumentationFile(incomingUserNextConfigObject, userBugTrackOptions) {
	if (process.env[MISSING_INSTRUMENTATION_FILE_WARNING_SHOWN] || process.env.BUGTRACK_SUPPRESS_INSTRUMENTATION_FILE_WARNING) return;
	const projectDir = process.cwd();
	const exists = (relativePath) => fs.existsSync(path.join(projectDir, relativePath));
	const routerDir = [
		"pages",
		path.join("src", "pages"),
		"app",
		path.join("src", "app")
	].find(exists);
	if (!routerDir) return;
	const instrumentationDir = path.dirname(routerDir);
	if ((incomingUserNextConfigObject.pageExtensions ?? require_util.DEFAULT_PAGE_EXTENSIONS).some((extension) => exists(path.join(instrumentationDir, `instrumentation.${extension}`)))) return;
	process.env[MISSING_INSTRUMENTATION_FILE_WARNING_SHOWN] = "1";
	require_buildLogger.getBuildLogger(userBugTrackOptions.silent).warn(`[@bugtrack/nextjs] Could not find an instrumentation file next to your ${routerDir} directory. Next.js production builds only load it from there, so the BugTrack SDK will not be initialized on the server. Create ${path.join(instrumentationDir, "instrumentation.ts")}, or move your existing instrumentation file there: https://docs.bugtrack.io/platforms/javascript/guides/nextjs/manual-setup/#register-server-side-sdk (you can suppress this warning by setting BUGTRACK_SUPPRESS_INSTRUMENTATION_FILE_WARNING=1 as environment variable)`);
}
/**
* Parses the major Next.js version number from a semver string.
*/
function getNextMajor(nextJsVersion) {
	if (!nextJsVersion) return;
	const { major } = (0, _bugtrack_core.parseSemver)(nextJsVersion);
	return major;
}
/**
* Reads and returns the Vercel crons configuration from vercel.json along with
* information about which instrumentation approach to use.
*
* - `_experimental.vercelCronsMonitoring`: New span-based approach (works for both App Router and Pages Router)
* - `webpack.automaticVercelMonitors`: Old wrapper-based approach (Pages Router only)
*
* If both are enabled, the new approach is preferred and a warning is logged.
*/
function maybeGetVercelCronsConfig(userBugTrackOptions) {
	const result = {
		config: void 0,
		strategy: void 0
	};
	if (!process.env.VERCEL) return result;
	const experimentalEnabled = userBugTrackOptions._experimental?.vercelCronsMonitoring === true;
	const legacyEnabled = userBugTrackOptions.webpack?.automaticVercelMonitors === true;
	if (!experimentalEnabled && !legacyEnabled) return result;
	const cronsJson = (0, _bugtrack_bundler_plugins_core.readVercelCronsJson)(process.cwd());
	if (!cronsJson) return result;
	result.config = JSON.parse(cronsJson);
	if (experimentalEnabled && legacyEnabled) {
		_bugtrack_core.debug.warn("[@bugtrack/nextjs] Both '_experimental.vercelCronsMonitoring' and 'webpack.automaticVercelMonitors' are enabled. Using the new span-based approach from '_experimental.vercelCronsMonitoring'. You can remove 'webpack.automaticVercelMonitors' from your config.");
		result.strategy = "spans";
	} else if (experimentalEnabled) {
		_bugtrack_core.debug.log("[@bugtrack/nextjs] Creating BugTrack cron monitors for your Vercel Cron Jobs using span-based instrumentation.");
		result.strategy = "spans";
	} else {
		_bugtrack_core.debug.log("[@bugtrack/nextjs] Creating BugTrack cron monitors for your Vercel Cron Jobs. You can disable this feature by setting the 'webpack.automaticVercelMonitors' option to false in your Next.js config.");
		result.strategy = "wrapper";
	}
	return result;
}
exports.filterRouteManifest = filterRouteManifest;
exports.getNextMajor = getNextMajor;
exports.maybeCreateRouteManifest = maybeCreateRouteManifest;
exports.maybeGetVercelCronsConfig = maybeGetVercelCronsConfig;
exports.maybeSetClientTraceMetadataOption = maybeSetClientTraceMetadataOption;
exports.maybeSetInstrumentationHookOption = maybeSetInstrumentationHookOption;
exports.maybeSetTurbopackPluginRuntimeStrategyOption = maybeSetTurbopackPluginRuntimeStrategyOption;
exports.maybeSetUpTunnelRouteRewriteRules = maybeSetUpTunnelRouteRewriteRules;
exports.resolveReleaseName = resolveReleaseName;
exports.shouldReturnEarlyInExperimentalBuildMode = shouldReturnEarlyInExperimentalBuildMode;
exports.warnIfMissingInstrumentationFile = warnIfMissingInstrumentationFile;
exports.warnIfMissingOnRouterTransitionStartHook = warnIfMissingOnRouterTransitionStartHook;

//# sourceMappingURL=getFinalConfigObjectUtils.js.map