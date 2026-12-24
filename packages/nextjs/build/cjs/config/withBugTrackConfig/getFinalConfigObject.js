const require_buildLogger = require("../buildLogger.js");
const require_util = require("../util.js");
const require_buildTime = require("./buildTime.js");
const require_getFinalConfigObjectBundlerUtils = require("./getFinalConfigObjectBundlerUtils.js");
const require_getFinalConfigObjectUtils = require("./getFinalConfigObjectUtils.js");
const require_release = require("./release.js");
// src/config/withBugTrackConfig/getFinalConfigObject.ts
/**
* Materializes the final Next.js config object with BugTrack's build-time integrations applied.
*
* Note: this mutates `incomingUserNextConfigObject` (to apply defaults).
*/
function getFinalConfigObject(incomingUserNextConfigObject, userBugTrackOptions) {
	const releaseName = require_getFinalConfigObjectUtils.resolveReleaseName(userBugTrackOptions);
	require_getFinalConfigObjectUtils.maybeSetUpTunnelRouteRewriteRules(incomingUserNextConfigObject, userBugTrackOptions);
	if (require_getFinalConfigObjectUtils.shouldReturnEarlyInExperimentalBuildMode(userBugTrackOptions.silent)) return incomingUserNextConfigObject;
	const routeManifest = require_getFinalConfigObjectUtils.maybeCreateRouteManifest(incomingUserNextConfigObject, userBugTrackOptions);
	const vercelCronsConfigResult = require_getFinalConfigObjectUtils.maybeGetVercelCronsConfig(userBugTrackOptions);
	require_buildTime.setUpBuildTimeVariables(incomingUserNextConfigObject, userBugTrackOptions, releaseName);
	require_release.maybeAddReleaseServerTimingHeader(incomingUserNextConfigObject, userBugTrackOptions, releaseName);
	const nextJsVersion = require_util.getNextjsVersion();
	const nextMajor = require_getFinalConfigObjectUtils.getNextMajor(nextJsVersion);
	require_getFinalConfigObjectUtils.maybeSetClientTraceMetadataOption(incomingUserNextConfigObject, nextJsVersion, userBugTrackOptions.silent);
	require_getFinalConfigObjectUtils.maybeSetInstrumentationHookOption(incomingUserNextConfigObject, nextJsVersion, userBugTrackOptions.silent);
	require_getFinalConfigObjectUtils.warnIfMissingOnRouterTransitionStartHook(userBugTrackOptions);
	require_getFinalConfigObjectUtils.warnIfMissingInstrumentationFile(incomingUserNextConfigObject, userBugTrackOptions);
	const bundlerInfo = require_getFinalConfigObjectBundlerUtils.getBundlerInfo(nextJsVersion);
	require_getFinalConfigObjectUtils.maybeSetTurbopackPluginRuntimeStrategyOption(incomingUserNextConfigObject, nextJsVersion, bundlerInfo.isTurbopack, userBugTrackOptions.silent);
	require_getFinalConfigObjectBundlerUtils.maybeWarnAboutUnsupportedTurbopack(nextJsVersion, bundlerInfo, userBugTrackOptions.silent);
	require_getFinalConfigObjectBundlerUtils.maybeWarnAboutTurbopackModuleMetadata(userBugTrackOptions, bundlerInfo);
	maybeWarnAboutApplicationKeyExcludeDependencies(userBugTrackOptions, bundlerInfo);
	require_getFinalConfigObjectBundlerUtils.maybeWarnAboutUnsupportedRunAfterProductionCompileHook(nextJsVersion, userBugTrackOptions, bundlerInfo);
	const turboPackConfig = require_getFinalConfigObjectBundlerUtils.maybeConstructTurbopackConfig(incomingUserNextConfigObject, userBugTrackOptions, routeManifest, nextJsVersion, bundlerInfo, vercelCronsConfigResult, releaseName);
	const shouldUseRunAfterProductionCompileHook = require_getFinalConfigObjectBundlerUtils.resolveUseRunAfterProductionCompileHookOption(userBugTrackOptions, bundlerInfo);
	const runAfterProductionCompileHookIsSetUp = require_getFinalConfigObjectBundlerUtils.maybeSetUpRunAfterProductionCompileHook({
		incomingUserNextConfigObject,
		userBugTrackOptions,
		releaseName,
		nextJsVersion,
		bundlerInfo,
		turboPackConfig,
		shouldUseRunAfterProductionCompileHook
	});
	require_getFinalConfigObjectBundlerUtils.maybeEnableTurbopackSourcemaps(incomingUserNextConfigObject, userBugTrackOptions, bundlerInfo, runAfterProductionCompileHookIsSetUp);
	require_getFinalConfigObjectBundlerUtils.maybeSetTurbopackTreeshakeDefines(incomingUserNextConfigObject, userBugTrackOptions, bundlerInfo);
	const buildTimeInstrumentation = require_getFinalConfigObjectBundlerUtils.resolveBuildTimeInstrumentationOption(userBugTrackOptions, bundlerInfo, nextJsVersion);
	return {
		...incomingUserNextConfigObject,
		...require_getFinalConfigObjectBundlerUtils.getServerExternalPackagesPatch(incomingUserNextConfigObject, nextMajor, buildTimeInstrumentation),
		...require_getFinalConfigObjectBundlerUtils.getWebpackPatch({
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
		...require_getFinalConfigObjectBundlerUtils.getTurbopackPatch(bundlerInfo, turboPackConfig),
		...require_getFinalConfigObjectBundlerUtils.getTurbopackServerModulesPatch(incomingUserNextConfigObject, bundlerInfo)
	};
}
function maybeWarnAboutApplicationKeyExcludeDependencies(userBugTrackOptions, bundlerInfo) {
	if (!userBugTrackOptions.applicationKeyExcludeDependencies) return;
	const logger = require_buildLogger.getBuildLogger(userBugTrackOptions.silent);
	if (!userBugTrackOptions.applicationKey) logger.warn("[@bugtrack/nextjs] `applicationKeyExcludeDependencies` requires `applicationKey` and has no effect without it.");
	else if (bundlerInfo.isWebpack) logger.warn("[@bugtrack/nextjs] `applicationKeyExcludeDependencies` only applies to Turbopack builds and has no effect on webpack builds.");
}
exports.getFinalConfigObject = getFinalConfigObject;

//# sourceMappingURL=getFinalConfigObject.js.map