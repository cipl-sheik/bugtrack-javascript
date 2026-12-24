import * as childProcess from "child_process";
import * as fs from "fs";
import * as path from "path";
import { isTracingExcludedAtBuildTime } from "../webpack.js";
import { hasOnlyAppRouterPages } from "./pagesRouterDetection.js";
import { shouldInjectReleaseIntoClient } from "./release.js";
import { getTunnelRouteInjectedValues } from "./tunnel.js";
// src/config/withBugTrackConfig/buildTime.ts
/**
* Adds BugTrack-related build-time variables to `nextConfig.env`.
*
* Note: this mutates `userNextConfig`.
*
* @param userNextConfig - The user's Next.js config object
* @param userBugTrackOptions - The BugTrack build options passed to `withBugTrackConfig`
* @param releaseName - The resolved release name, if any
* @param projectDir - The Next.js project root
*/
function setUpBuildTimeVariables(userNextConfig, userBugTrackOptions, releaseName, projectDir = process.cwd()) {
	const assetPrefix = userNextConfig.assetPrefix || userNextConfig.basePath || "";
	const basePath = userNextConfig.basePath ?? "";
	const buildTimeVariables = {
		_bugtrackRewriteFramesDistDir: userNextConfig.distDir?.replace(/\\/g, "\\\\") || ".next",
		_bugtrackRewriteFramesAssetPrefixPath: assetPrefix ? new URL(assetPrefix, "http://dogs.are.great").pathname.replace(/\/$/, "") : "",
		...getTunnelRouteInjectedValues(userNextConfig, userBugTrackOptions)
	};
	if (userNextConfig.assetPrefix) buildTimeVariables._assetsPrefix = userNextConfig.assetPrefix;
	if (userBugTrackOptions._experimental?.thirdPartyOriginStackFrames) buildTimeVariables._experimentalThirdPartyOriginStackFrames = "true";
	if (basePath) buildTimeVariables._bugtrackBasePath = basePath;
	if (userNextConfig.trailingSlash) buildTimeVariables._bugtrackTrailingSlash = "true";
	if (userNextConfig.assetPrefix) buildTimeVariables._bugtrackAssetPrefix = userNextConfig.assetPrefix;
	if (userBugTrackOptions._experimental?.thirdPartyOriginStackFrames) buildTimeVariables._experimentalThirdPartyOriginStackFrames = "true";
	if (releaseName && shouldInjectReleaseIntoClient(userNextConfig, userBugTrackOptions)) buildTimeVariables._bugtrackRelease = releaseName;
	if (userNextConfig.cacheComponents) buildTimeVariables._bugtrackCacheComponents = "true";
	if (userBugTrackOptions.deterministicPrerenders) buildTimeVariables._bugtrackDeterministicPrerenders = "true";
	if (isTracingExcludedAtBuildTime(userNextConfig, userBugTrackOptions, "client")) buildTimeVariables._bugtrackTracing = "false";
	if (hasOnlyAppRouterPages(projectDir)) buildTimeVariables._bugtrackHasPagesRouter = "false";
	if (typeof userNextConfig.env === "object") userNextConfig.env = {
		...buildTimeVariables,
		...userNextConfig.env
	};
	else if (userNextConfig.env === void 0) userNextConfig.env = buildTimeVariables;
}
/**
* Returns the current git SHA (HEAD), if available.
*
* This is a best-effort helper and returns `undefined` if git isn't available or the cwd isn't a git repo.
*/
function getGitRevision() {
	let gitRevision;
	try {
		gitRevision = childProcess.execSync("git rev-parse HEAD", {
			stdio: [
				"ignore",
				"pipe",
				"ignore"
			],
			windowsHide: true
		}).toString().trim();
	} catch {}
	return gitRevision;
}
/**
* Reads the project's `instrumentation-client.(js|ts)` file contents, if present.
*
* @returns The file contents, or `undefined` if the file can't be found/read
*/
function getInstrumentationClientFileContents() {
	for (const pathSegments of [
		["src", "instrumentation-client.ts"],
		["src", "instrumentation-client.js"],
		["instrumentation-client.ts"],
		["instrumentation-client.js"]
	]) try {
		return fs.readFileSync(path.join(process.cwd(), ...pathSegments), "utf-8");
	} catch {}
}
export { getGitRevision, getInstrumentationClientFileContents, setUpBuildTimeVariables };

//# sourceMappingURL=buildTime.js.map