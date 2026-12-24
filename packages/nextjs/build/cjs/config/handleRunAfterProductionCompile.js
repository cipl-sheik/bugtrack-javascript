const require_runtime = require("../_virtual/core/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let fs = require("fs");
let path = require("path");
const require_buildLogger = require("./buildLogger.js");
const require_getBuildPluginOptions = require("./getBuildPluginOptions.js");
const require_sourceMapOptions = require("./sourceMapOptions.js");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/config/handleRunAfterProductionCompile.ts
/**
* This function is called by Next.js after the production build is complete.
* It is used to upload sourcemaps to BugTrack.
*/
async function handleRunAfterProductionCompile({ releaseName, distDir, buildTool, usesNativeDebugIds, sriEnabled }, bugtrackBuildOptions) {
	const logger = require_buildLogger.getBuildLogger(bugtrackBuildOptions.silent);
	if (bugtrackBuildOptions.debug) logger.debug("[@bugtrack/nextjs] Running runAfterProductionCompile logic.");
	const { createBugTrackBuildPluginManager } = (0, _bugtrack_core_server.loadModule)("@bugtrack/bundler-plugins/core", module) ?? {};
	if (!createBugTrackBuildPluginManager) {
		logger.warn("[@bugtrack/nextjs] Could not load build manager package. Will not run runAfterProductionCompile logic.");
		return;
	}
	const options = require_getBuildPluginOptions.getBuildPluginOptions({
		bugtrackBuildOptions,
		releaseName,
		distDirAbsPath: distDir,
		buildTool: `after-production-compile-${buildTool}`
	});
	const bugtrackBuildPluginManager = createBugTrackBuildPluginManager(options, {
		buildTool,
		loggerPrefix: "[@bugtrack/nextjs - After Production Compile]"
	});
	await bugtrackBuildPluginManager.telemetry.emitBundlerPluginExecutionSignal();
	await bugtrackBuildPluginManager.createRelease();
	const { injectDebugIds } = (0, _bugtrack_core.resolveSourceMapsFeatures)(bugtrackBuildOptions.sourcemaps);
	if (!usesNativeDebugIds && injectDebugIds) await bugtrackBuildPluginManager.injectDebugIds([distDir]);
	await bugtrackBuildPluginManager.uploadSourcemaps([distDir], { prepareArtifacts: false });
	const deleteSourcemapsAfterUpload = require_sourceMapOptions.getDeleteSourceMapsOption(bugtrackBuildOptions) ?? false;
	if (deleteSourcemapsAfterUpload && buildTool === "turbopack" && !bugtrackBuildOptions.sourcemaps?.assets && (0, _bugtrack_core.resolveSourceMapsFeatures)(options.sourcemaps).injectDebugIds) await warnAboutUncoveredSourcemaps(path.join(distDir, "static"), options.sourcemaps?.assets, bugtrackBuildOptions.silent);
	await bugtrackBuildPluginManager.deleteArtifacts();
	if (deleteSourcemapsAfterUpload && buildTool === "turbopack" && !sriEnabled) await stripSourceMappingURLComments(path.join(distDir, "static"), bugtrackBuildOptions);
	if (deleteSourcemapsAfterUpload && buildTool === "turbopack" && sriEnabled && bugtrackBuildOptions.debug) logger.debug("[@bugtrack/nextjs] Skipping sourceMappingURL comment stripping because Subresource Integrity (SRI) is enabled.");
}
async function warnAboutUncoveredSourcemaps(staticDir, uploadAssets, silent) {
	let entries;
	try {
		entries = await fs.promises.readdir(staticDir, { recursive: true }).then((e) => e.map((f) => String(f)));
	} catch {
		return;
	}
	const assetPaths = (Array.isArray(uploadAssets) ? uploadAssets : uploadAssets ? [uploadAssets] : []).map((p) => p.replace(/\\/g, "/"));
	const staticDirPosix = staticDir.replace(/\\/g, "/");
	const uncovered = entries.filter((entry) => /\.(js|mjs|cjs)\.map$/.test(entry)).map((entry) => path.posix.join(staticDirPosix, entry.replace(/\\/g, "/"))).filter((mapPath) => !assetPaths.some((assetPath) => mapPath === assetPath || mapPath.startsWith(`${assetPath}/`)));
	if (uncovered.length > 0) require_buildLogger.getBuildLogger(silent).warn(`[@bugtrack/nextjs] Found ${uncovered.length} source map file(s) under "${staticDir}" (e.g. "${uncovered[0]}") that are not covered by the source map upload patterns and will be deleted without having been uploaded to BugTrack. Stack traces for the affected files will not be symbolicated. Set the \`sourcemaps.assets\` option in \`withBugTrackConfig\` to cover these files.`);
}
const SOURCEMAPPING_URL_COMMENT_REGEX = /(?:^|\r?\n)\/\/[#@] sourceMappingURL=[^\s'"`*]+\s*?(?=(?:\r?\n\/\/# debugId=[\da-fA-F-]+\s*)?$)/;
const CSS_SOURCEMAPPING_URL_COMMENT_REGEX = /\n?\/\*[#@] sourceMappingURL=[^\s*]+\s*\*\/\s*$/;
/**
* Strips sourceMappingURL comments from all JS/MJS/CJS/CSS files in the given directory.
* This prevents browsers from requesting deleted .map files.
*/
async function stripSourceMappingURLComments(staticDir, { debug, silent } = {}) {
	let entries;
	try {
		entries = await fs.promises.readdir(staticDir, { recursive: true }).then((e) => e.map((f) => String(f)));
	} catch {
		return;
	}
	const filesToProcess = entries.filter((f) => f.endsWith(".js") || f.endsWith(".mjs") || f.endsWith(".cjs") || f.endsWith(".css"));
	const strippedCount = (await Promise.all(filesToProcess.map(async (file) => {
		const filePath = path.join(staticDir, file);
		try {
			const content = await fs.promises.readFile(filePath, "utf-8");
			const regex = file.endsWith(".css") ? CSS_SOURCEMAPPING_URL_COMMENT_REGEX : SOURCEMAPPING_URL_COMMENT_REGEX;
			const strippedContent = content.replace(regex, "");
			if (strippedContent !== content) {
				await fs.promises.writeFile(filePath, strippedContent, "utf-8");
				return file;
			}
		} catch {}
	}))).filter(Boolean).length;
	if (debug && strippedCount > 0) require_buildLogger.getBuildLogger(silent).debug(`[@bugtrack/nextjs] Stripped sourceMappingURL comments from ${String(strippedCount)} file(s) to prevent requests for deleted source maps.`);
}
exports.handleRunAfterProductionCompile = handleRunAfterProductionCompile;
exports.stripSourceMappingURLComments = stripSourceMappingURLComments;

//# sourceMappingURL=handleRunAfterProductionCompile.js.map