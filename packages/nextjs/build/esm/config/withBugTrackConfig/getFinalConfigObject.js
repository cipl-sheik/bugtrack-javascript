import { getBuildLogger } from "../buildLogger.js";
import { getNextjsVersion } from "../util.js";
import { setUpBuildTimeVariables } from "./buildTime.js";
import { getBundlerInfo, getServerExternalPackagesPatch, getTurbopackPatch, getTurbopackServerModulesPatch, getWebpackPatch, maybeConstructTurbopackConfig, maybeEnableTurbopackSourcemaps, maybeSetTurbopackTreeshakeDefines, maybeSetUpRunAfterProductionCompileHook, maybeWarnAboutTurbopackModuleMetadata, maybeWarnAboutUnsupportedRunAfterProductionCompileHook, maybeWarnAboutUnsupportedTurbopack, resolveBuildTimeInstrumentationOption, resolveUseRunAfterProductionCompileHookOption } from "./getFinalConfigObjectBundlerUtils.js";
import { getNextMajor, maybeCreateRouteManifest, maybeGetVercelCronsConfig, maybeSetClientTraceMetadataOption, maybeSetInstrumentationHookOption, maybeSetTurbopackPluginRuntimeStrategyOption, maybeSetUpTunnelRouteRewriteRules, resolveReleaseName, shouldReturnEarlyInExperimentalBuildMode, warnIfMissingInstrumentationFile, warnIfMissingOnRouterTransitionStartHook } from "./getFinalConfigObjectUtils.js";
import { maybeAddReleaseServerTimingHeader } from "./release.js";
// src/config/withBugTrackConfig/getFinalConfigObject.ts
/**
* Materializes the final Next.js config object with BugTrack's build-time integrations applied.
*
* Note: this mutates `incomingUserNextConfigObject` (to apply defaults).
*/
function getFinalConfigObject(incomingUserNextConfigObject, userBugTrackOptions) {
	const releaseName = resolveReleaseName(userBugTrackOptions);
	maybeSetUpTunnelRouteRewriteRules(incomingUserNextConfigObject, userBugTrackOptions);
	if (shouldReturnEarlyInExperimentalBuildMode(userBugTrackOptions.silent)) return incomingUserNextConfigObject;
	const routeManifest = maybeCreateRouteManifest(incomingUserNextConfigObject, userBugTrackOptions);
	const vercelCronsConfigResult = maybeGetVercelCronsConfig(userBugTrackOptions);
	setUpBuildTimeVariables(incomingUserNextConfigObject, userBugTrackOptions, releaseName);
	maybeAddReleaseServerTimingHeader(incomingUserNextConfigObject, userBugTrackOptions, releaseName);
	const nextJsVersion = getNextjsVersion();
	const nextMajor = getNextMajor(nextJsVersion);
	maybeSetClientTraceMetadataOption(incomingUserNextConfigObject, nextJsVersion, userBugTrackOptions.silent);
	maybeSetInstrumentationHookOption(incomingUserNextConfigObject, nextJsVersion, userBugTrackOptions.silent);
	warnIfMissingOnRouterTransitionStartHook(userBugTrackOptions);
	warnIfMissingInstrumentationFile(incomingUserNextConfigObject, userBugTrackOptions);
	const bundlerInfo = getBundlerInfo(nextJsVersion);
	maybeSetTurbopackPluginRuntimeStrategyOption(incomingUserNextConfigObject, nextJsVersion, bundlerInfo.isTurbopack, userBugTrackOptions.silent);
	maybeWarnAboutUnsupportedTurbopack(nextJsVersion, bundlerInfo, userBugTrackOptions.silent);
	maybeWarnAboutTurbopackModuleMetadata(userBugTrackOptions, bundlerInfo);
	maybeWarnAboutApplicationKeyExcludeDependencies(userBugTrackOptions, bundlerInfo);
	maybeWarnAboutUnsupportedRunAfterProductionCompileHook(nextJsVersion, userBugTrackOptions, bundlerInfo);
	const turboPackConfig = maybeConstructTurbopackConfig(incomingUserNextConfigObject, userBugTrackOptions, routeManifest, nextJsVersion, bundlerInfo, vercelCronsConfigResult, releaseName);
	const shouldUseRunAfterProductionCompileHook = resolveUseRunAfterProductionCompileHookOption(userBugTrackOptions, bundlerInfo);
	const runAfterProductionCompileHookIsSetUp = maybeSetUpRunAfterProductionCompileHook({
		incomingUserNextConfigObject,
		userBugTrackOptions,
		releaseName,
		nextJsVersion,
		bundlerInfo,
		turboPackConfig,
		shouldUseRunAfterProductionCompileHook
	});
	maybeEnableTurbopackSourcemaps(incomingUserNextConfigObject, userBugTrackOptions, bundlerInfo, runAfterProductionCompileHookIsSetUp);
	maybeSetTurbopackTreeshakeDefines(incomingUserNextConfigObject, userBugTrackOptions, bundlerInfo);
	const buildTimeInstrumentation = resolveBuildTimeInstrumentationOption(userBugTrackOptions, bundlerInfo, nextJsVersion);
	return {
		...incomingUserNextConfigObject,
		...getServerExternalPackagesPatch(incomingUserNextConfigObject, nextMajor, buildTimeInstrumentation),
		...getWebpackPatch({
			incomingUserNextConfigObject,
			userBugTrackOptions,
			releaseName,
			routeManifest,
			nextJsVersion,
			shouldUseRunAfterProductionCompileHook,
			hookIsSetUp: runAfterProductionCompileHookIsSetUp,
			bundlerInfo,
			vercelCronsConfigResult
		}),
		...getTurbopackPatch(bundlerInfo, turboPackConfig),
		...getTurbopackServerModulesPatch(incomingUserNextConfigObject, bundlerInfo)
	};
}
function maybeWarnAboutApplicationKeyExcludeDependencies(userBugTrackOptions, bundlerInfo) {
	if (!userBugTrackOptions.applicationKeyExcludeDependencies) return;
	const logger = getBuildLogger(userBugTrackOptions.silent);
	if (!userBugTrackOptions.applicationKey) logger.warn("[@bugtrack/nextjs] `applicationKeyExcludeDependencies` requires `applicationKey` and has no effect without it.");
	else if (bundlerInfo.isWebpack) logger.warn("[@bugtrack/nextjs] `applicationKeyExcludeDependencies` only applies to Turbopack builds and has no effect on webpack builds.");
}
export { getFinalConfigObject };

//# sourceMappingURL=getFinalConfigObject.js.map