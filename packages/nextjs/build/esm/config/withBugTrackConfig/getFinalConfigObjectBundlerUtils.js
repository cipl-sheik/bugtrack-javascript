import { getInstalledModules } from "@bugtrack/bundler-plugins/loader-utils";
import { stringifyForCodeInjection } from "@bugtrack/core";
import { BUNDLE_SAFE_INSTRUMENTED_PACKAGES, ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES, filterInstrumentedExternals } from "../diagnosticsChannelInjection.js";
import { getBuildLogger } from "../buildLogger.js";
import { handleRunAfterProductionCompile } from "../handleRunAfterProductionCompile.js";
import { SDK_DELETES_SOURCE_MAPS_MESSAGE, bugtrackEnablesSourceMaps, getDeleteSourceMapsOption, setSdkDeletesSourceMaps } from "../sourceMapOptions.js";
import "../turbopack/index.js";
import { detectActiveBundler, supportsProductionCompileHook, supportsTurbopackRuleCondition } from "../util.js";
import { constructWebpackConfigFunction, getExcludeTracing, getTreeshakeDefines } from "../webpack.js";
import { constructTurbopackConfig } from "../turbopack/constructTurbopackConfig.js";
import { DEFAULT_SERVER_EXTERNAL_PACKAGES } from "./constants.js";
// src/config/withBugTrackConfig/getFinalConfigObjectBundlerUtils.ts
const UNSUPPORTED_TURBOPACK_WARNING_SHOWN = "__BUGTRACK_UNSUPPORTED_TURBOPACK_WARNING_SHOWN__";
/**
* Detects which bundler is active (webpack vs turbopack) and whether turbopack features are supported.
*/
function getBundlerInfo(nextJsVersion) {
	const activeBundler = detectActiveBundler();
	return {
		isTurbopack: activeBundler === "turbopack",
		isWebpack: activeBundler === "webpack",
		isTurbopackSupported: supportsProductionCompileHook(nextJsVersion ?? "")
	};
}
/**
* Warns if turbopack is in use but the detected Next.js version is unsupported.
*/
function maybeWarnAboutUnsupportedTurbopack(nextJsVersion, bundlerInfo, silent) {
	if (!bundlerInfo.isTurbopackSupported && bundlerInfo.isTurbopack && !silent && process.env[UNSUPPORTED_TURBOPACK_WARNING_SHOWN] !== "1") {
		process.env[UNSUPPORTED_TURBOPACK_WARNING_SHOWN] = "1";
		getBuildLogger(silent).warn(`[@bugtrack/nextjs] WARNING: You are using the BugTrack SDK with Turbopack. The BugTrack SDK is compatible with Turbopack on Next.js version 15.4.1 or later. You are currently on ${nextJsVersion}. Please upgrade to a newer Next.js version to use the BugTrack SDK with Turbopack.`);
	}
}
/**
* Warns if `moduleMetadata` is set on a Turbopack build, where it currently has no effect.
*
* The Turbopack metadata loader only injects `applicationKey`; arbitrary `moduleMetadata` is
* webpack-only for now. Without this warning the option would be a silent no-op on Next.js 16+,
* where Turbopack is the default.
*/
function maybeWarnAboutTurbopackModuleMetadata(userBugTrackOptions, bundlerInfo) {
	if (bundlerInfo.isTurbopack && userBugTrackOptions.moduleMetadata) getBuildLogger(userBugTrackOptions.silent).warn("[@bugtrack/nextjs] WARNING: `moduleMetadata` is currently only applied on webpack builds and has no effect on Turbopack builds. Use `applicationKey` if you need `thirdPartyErrorFilterIntegration` support, which works on both bundlers.");
}
/**
* Warns if `useRunAfterProductionCompileHook` is enabled in webpack mode but the Next.js version is unsupported.
*/
function maybeWarnAboutUnsupportedRunAfterProductionCompileHook(nextJsVersion, userBugTrackOptions, bundlerInfo) {
	if (userBugTrackOptions.useRunAfterProductionCompileHook && !supportsProductionCompileHook(nextJsVersion ?? "") && bundlerInfo.isWebpack) getBuildLogger(userBugTrackOptions.silent).warn("[@bugtrack/nextjs] The configured `useRunAfterProductionCompileHook` option is not compatible with your current Next.js version. This option is only supported on Next.js version 15.4.1 or later. Will not run source map and release management logic.");
}
/**
* Constructs turbopack config when turbopack is active.
*/
function maybeConstructTurbopackConfig(incomingUserNextConfigObject, userBugTrackOptions, routeManifest, nextJsVersion, bundlerInfo, vercelCronsConfigResult, releaseName) {
	if (!bundlerInfo.isTurbopack) return;
	const vercelCronsConfig = vercelCronsConfigResult.strategy === "spans" ? vercelCronsConfigResult.config : void 0;
	return constructTurbopackConfig({
		userNextConfig: incomingUserNextConfigObject,
		userBugTrackOptions,
		routeManifest,
		nextJsVersion,
		vercelCronsConfig,
		releaseName
	});
}
/**
* Resolves whether to wire up orchestrion build-time instrumentation.
*
* Only on when the transform can actually run: Turbopack needs rule `condition`s (Next.js 16+), and
* webpack needs BugTrack's config. Otherwise un-externalizing the bundle-safe packages would leave
* them bundled *and* uninstrumented, so keep the feature off.
*/
function resolveBuildTimeInstrumentationOption(userBugTrackOptions, bundlerInfo, nextJsVersion) {
	if (userBugTrackOptions.buildTimeInstrumentation === false) return false;
	if (bundlerInfo.isTurbopack) return !!nextJsVersion && supportsTurbopackRuleCondition(nextJsVersion);
	return !userBugTrackOptions.webpack?.disableBugTrackConfig;
}
/**
* Resolves whether to use the `runAfterProductionCompile` hook based on options and bundler.
*/
function resolveUseRunAfterProductionCompileHookOption(userBugTrackOptions, bundlerInfo) {
	return userBugTrackOptions.useRunAfterProductionCompileHook ?? (bundlerInfo.isTurbopack ? true : false);
}
/**
* Hooks into Next.js' `compiler.runAfterProductionCompile` to run BugTrack release/sourcemap handling.
*
* Note: this mutates `incomingUserNextConfigObject`.
*
* @returns Whether the hook is set up.
*/
function maybeSetUpRunAfterProductionCompileHook({ incomingUserNextConfigObject, userBugTrackOptions, releaseName, nextJsVersion, bundlerInfo, turboPackConfig, shouldUseRunAfterProductionCompileHook }) {
	if (!shouldUseRunAfterProductionCompileHook || !supportsProductionCompileHook(nextJsVersion ?? "")) return false;
	const runBugTrackHook = (distDir) => handleRunAfterProductionCompile({
		releaseName,
		distDir,
		buildTool: bundlerInfo.isTurbopack ? "turbopack" : "webpack",
		usesNativeDebugIds: bundlerInfo.isTurbopack ? turboPackConfig?.debugIds : void 0,
		sriEnabled: !!incomingUserNextConfigObject.experimental?.sri
	}, userBugTrackOptions);
	if (incomingUserNextConfigObject?.compiler?.runAfterProductionCompile === void 0) {
		incomingUserNextConfigObject.compiler ?? (incomingUserNextConfigObject.compiler = {});
		incomingUserNextConfigObject.compiler.runAfterProductionCompile = async ({ distDir }) => {
			await runBugTrackHook(distDir);
		};
		return true;
	}
	if (typeof incomingUserNextConfigObject.compiler.runAfterProductionCompile === "function") {
		incomingUserNextConfigObject.compiler.runAfterProductionCompile = new Proxy(incomingUserNextConfigObject.compiler.runAfterProductionCompile, { async apply(target, thisArg, argArray) {
			const { distDir } = argArray[0] ?? { distDir: ".next" };
			await target.apply(thisArg, argArray);
			await runBugTrackHook(distDir);
		} });
		return true;
	}
	getBuildLogger(userBugTrackOptions.silent).warn("[@bugtrack/nextjs] The configured `compiler.runAfterProductionCompile` option is not a function. Will not run source map and release management logic.");
	return false;
}
/**
* For supported turbopack builds, auto-enables browser sourcemaps and defaults to deleting them after upload.
*
* Note: this mutates `incomingUserNextConfigObject`.
*
* @param hookIsSetUp Whether the `runAfterProductionCompile` hook is set up. Only this hook uploads and
* deletes the source maps of a turbopack build. Without it they would stay in `.next/static`, where
* they are served publicly.
*/
function maybeEnableTurbopackSourcemaps(incomingUserNextConfigObject, userBugTrackOptions, bundlerInfo, hookIsSetUp) {
	const { isTurbopack, isTurbopackSupported } = bundlerInfo;
	if (!isTurbopackSupported || !isTurbopack || !bugtrackEnablesSourceMaps(userBugTrackOptions, hookIsSetUp)) return;
	if (incomingUserNextConfigObject.productionBrowserSourceMaps !== void 0) return;
	const logger = getBuildLogger(userBugTrackOptions.silent);
	if (userBugTrackOptions.debug) logger.log("[@bugtrack/nextjs] Automatically enabling browser source map generation for turbopack build.");
	incomingUserNextConfigObject.productionBrowserSourceMaps = true;
	if (getDeleteSourceMapsOption(userBugTrackOptions) !== void 0) return;
	if (userBugTrackOptions.debug) logger.warn(SDK_DELETES_SOURCE_MAPS_MESSAGE);
	setSdkDeletesSourceMaps(userBugTrackOptions);
}
/**
* Returns the patch which ensures server-side auto-instrumented packages are externalized.
*/
function getServerExternalPackagesPatch(incomingUserNextConfigObject, nextMajor, buildTimeInstrumentation = false) {
	const mergeExternals = (userProvided) => {
		const defaults = buildTimeInstrumentation ? filterInstrumentedExternals(DEFAULT_SERVER_EXTERNAL_PACKAGES, BUNDLE_SAFE_INSTRUMENTED_PACKAGES) : DEFAULT_SERVER_EXTERNAL_PACKAGES;
		return [
			...userProvided || [],
			...defaults,
			...buildTimeInstrumentation ? ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES : [],
			...(process.versions.bun || process.versions.deno) && !incomingUserNextConfigObject.transpilePackages?.includes("@bugtrack/nextjs") ? ["@bugtrack/nextjs"] : []
		];
	};
	if (nextMajor && nextMajor >= 15) return { serverExternalPackages: mergeExternals(incomingUserNextConfigObject.serverExternalPackages) };
	return { experimental: {
		...incomingUserNextConfigObject.experimental,
		serverComponentsExternalPackages: mergeExternals(incomingUserNextConfigObject.experimental?.serverComponentsExternalPackages)
	} };
}
/**
* Returns the patch for injecting BugTrack's webpack config function (if enabled and applicable).
*/
function getWebpackPatch({ incomingUserNextConfigObject, userBugTrackOptions, releaseName, routeManifest, nextJsVersion, shouldUseRunAfterProductionCompileHook, hookIsSetUp, bundlerInfo, vercelCronsConfigResult }) {
	if (!bundlerInfo.isWebpack || userBugTrackOptions.webpack?.disableBugTrackConfig) return {};
	return { webpack: constructWebpackConfigFunction({
		userNextConfig: incomingUserNextConfigObject,
		userBugTrackOptions,
		releaseName,
		routeManifest,
		nextJsVersion,
		useRunAfterProductionCompileHook: shouldUseRunAfterProductionCompileHook,
		sourceMapUploadStepRuns: !shouldUseRunAfterProductionCompileHook || hookIsSetUp,
		vercelCronsConfigResult
	}) };
}
/**
* Applies the `bundleSizeOptimizations` flags to Turbopack builds through `compiler.define`.
*
* Note: this mutates `incomingUserNextConfigObject`.
*/
function maybeSetTurbopackTreeshakeDefines(incomingUserNextConfigObject, userBugTrackOptions, bundlerInfo) {
	if (!bundlerInfo.isTurbopackSupported || !bundlerInfo.isTurbopack) return;
	const defines = getTreeshakeDefines(userBugTrackOptions);
	if (Object.keys(defines).length > 0) incomingUserNextConfigObject.compiler = {
		...incomingUserNextConfigObject.compiler,
		define: {
			...defines,
			...incomingUserNextConfigObject.compiler?.define
		}
	};
	const excludeTracing = getExcludeTracing(userBugTrackOptions);
	if (excludeTracing.server && !excludeTracing.client && incomingUserNextConfigObject.compiler?.define?.__BUGTRACK_TRACING__ === void 0) incomingUserNextConfigObject.compiler = {
		...incomingUserNextConfigObject.compiler,
		defineServer: {
			__BUGTRACK_TRACING__: false,
			...incomingUserNextConfigObject.compiler?.defineServer
		}
	};
}
/**
* Returns the patch that replaces the `__BUGTRACK_SERVER_MODULES__` placeholder in Turbopack server builds through
* `compiler.defineServer`, like the BugTrack webpack plugin does for webpack builds.
*/
function getTurbopackServerModulesPatch(incomingUserNextConfigObject, bundlerInfo) {
	if (!bundlerInfo.isTurbopackSupported || !bundlerInfo.isTurbopack) return {};
	const serverModules = getInstalledModules(process.cwd());
	if (Object.keys(serverModules).length === 0) return {};
	return { compiler: {
		...incomingUserNextConfigObject.compiler,
		defineServer: {
			__BUGTRACK_SERVER_MODULES__: stringifyForCodeInjection(serverModules),
			...incomingUserNextConfigObject.compiler?.defineServer
		}
	} };
}
/**
* Returns the patch for adding turbopack config (if enabled and supported).
*/
function getTurbopackPatch(bundlerInfo, turboPackConfig) {
	if (!bundlerInfo.isTurbopackSupported || !bundlerInfo.isTurbopack) return {};
	return { turbopack: turboPackConfig };
}
export { getBundlerInfo, getServerExternalPackagesPatch, getTurbopackPatch, getTurbopackServerModulesPatch, getWebpackPatch, maybeConstructTurbopackConfig, maybeEnableTurbopackSourcemaps, maybeSetTurbopackTreeshakeDefines, maybeSetUpRunAfterProductionCompileHook, maybeWarnAboutTurbopackModuleMetadata, maybeWarnAboutUnsupportedRunAfterProductionCompileHook, maybeWarnAboutUnsupportedTurbopack, resolveBuildTimeInstrumentationOption, resolveUseRunAfterProductionCompileHookOption };

//# sourceMappingURL=getFinalConfigObjectBundlerUtils.js.map