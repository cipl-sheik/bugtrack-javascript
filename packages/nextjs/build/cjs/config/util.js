const require_runtime = require("../_virtual/core/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let fs = require("fs");
let module$1 = require("module");
fs = require_runtime.__toESM(fs);
// src/config/util.ts
const DEFAULT_PAGE_EXTENSIONS = [
	"tsx",
	"ts",
	"jsx",
	"js"
];
/**
* Returns the version of Next.js installed in the project, or undefined if it cannot be determined.
*/
function getNextjsVersion() {
	const nextjsPackageJsonPath = resolveNextjsPackageJson();
	if (nextjsPackageJsonPath) try {
		return JSON.parse(fs.readFileSync(nextjsPackageJsonPath, { encoding: "utf-8" })).version;
	} catch {}
}
let sdkRequire;
sdkRequire = (0, module$1.createRequire)(__filename);
function resolveNextjsPackageJson() {
	for (const nodeRequire of [(0, module$1.createRequire)(`${process.cwd()}/`), sdkRequire]) try {
		return nodeRequire.resolve("next/package.json");
	} catch {}
}
/**
* Checks if the current Next.js version supports the runAfterProductionCompile hook.
* This hook was introduced in Next.js 15.4.1. (https://github.com/vercel/next.js/pull/77345)
*
* @param version - version string to check.
* @returns true if Next.js version is 15.4.1 or higher
*/
function supportsProductionCompileHook(version) {
	const versionToCheck = version;
	if (!versionToCheck) return false;
	const { major, minor, patch } = (0, _bugtrack_core.parseSemver)(versionToCheck);
	if (major === void 0 || minor === void 0 || patch === void 0) return false;
	if (major > 15) return true;
	if (major === 15) {
		if (minor > 4) return true;
		if (minor === 4 && patch >= 1) return true;
		return false;
	}
	return false;
}
/**
* Checks if the current Next.js version supports the `condition` field in Turbopack rules.
* This field was introduced in Next.js 16.
*
* @param version - version string to check.
* @returns true if Next.js version is 16 or higher
*/
function supportsTurbopackRuleCondition(version) {
	if (!version) return false;
	const { major } = (0, _bugtrack_core.parseSemver)(version);
	if (major === void 0) return false;
	return major >= 16;
}
/**
* Checks if the current Next.js version supports native debug ids for turbopack.
* This feature was first introduced in Next.js v15.6.0-canary.36 and marked stable in Next.js v16
*
* @param version - version string to check.
* @returns true if Next.js version supports native debug ids for turbopack builds
*/
function supportsNativeDebugIds(version) {
	if (!version) return false;
	const { major, minor, prerelease } = (0, _bugtrack_core.parseSemver)(version);
	if (major === void 0 || minor === void 0) return false;
	if (major >= 16) return true;
	if (major === 15 && prerelease?.startsWith("canary.")) {
		if (minor > 6) return true;
		if (minor === 6) {
			if (parseInt(prerelease.split(".")[1] || "0", 10) >= 36) return true;
		}
	}
	return false;
}
/**
* Checks if the given Next.js version requires the `experimental.instrumentationHook` option.
* Next.js 15.0.0 and higher (including certain RC and canary versions) no longer require this option
* and will print a warning if it is set.
*
* @param version - version string to check.
* @returns true if the version requires the instrumentationHook option to be set
*/
function requiresInstrumentationHook(version) {
	if (!version) return true;
	const { major, minor, patch, prerelease } = (0, _bugtrack_core.parseSemver)(version);
	if (major === void 0 || minor === void 0 || patch === void 0) return true;
	if (major >= 16) return false;
	if (major < 15) return true;
	if (!prerelease) return false;
	if (minor > 0 || patch > 0) return false;
	if (prerelease.startsWith("rc.")) return parseInt(prerelease.split(".")[1] || "0", 10) === 0;
	if (prerelease.startsWith("canary.")) return parseInt(prerelease.split(".")[1] || "0", 10) < 124;
	return true;
}
/**
* Determines which bundler is actually being used based on environment variables,
* and CLI flags.
*
* @returns 'turbopack' or 'webpack'
*/
function detectActiveBundler() {
	const turbopackEnv = process.env.TURBOPACK;
	if (turbopackEnv && turbopackEnv !== "false" && turbopackEnv !== "0" || process.argv.includes("--turbo")) return "turbopack";
	else return "webpack";
}
exports.DEFAULT_PAGE_EXTENSIONS = DEFAULT_PAGE_EXTENSIONS;
exports.detectActiveBundler = detectActiveBundler;
exports.getNextjsVersion = getNextjsVersion;
exports.requiresInstrumentationHook = requiresInstrumentationHook;
exports.supportsNativeDebugIds = supportsNativeDebugIds;
exports.supportsProductionCompileHook = supportsProductionCompileHook;
exports.supportsTurbopackRuleCondition = supportsTurbopackRuleCondition;

//# sourceMappingURL=util.js.map