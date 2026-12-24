const require_runtime = require("../../_virtual/_rolldown/runtime.js");
let node_fs_promises = require("node:fs/promises");
let node_path = require("node:path");
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
require("../makeEnableSourceMapsPlugin.js");
node_path = require_runtime.__toESM(node_path);
// src/vite/buildEnd/handleOnBuildEnd.ts
function getBugTrackConfig(viteConfig) {
	if (!viteConfig || typeof viteConfig !== "object" || !("bugtrackConfig" in viteConfig)) console.error("[BugTrack] bugtrackConfig not found - it needs to be passed to vite.config.ts");
	return viteConfig.bugtrackConfig;
}
/** Glob patterns need forward slashes, but React Router resolves `buildDirectory` with the platform separator. */
function toGlobPath(directory) {
	return directory.split(node_path.sep).join("/");
}
/**
* A build end hook that handles BugTrack release creation and source map uploads.
* It creates a new BugTrack release if configured, uploads source maps to BugTrack,
* and optionally deletes the source map files after upload.
*/
const bugtrackOnBuildEnd = async ({ reactRouterConfig, viteConfig }) => {
	const bugtrackConfig = getBugTrackConfig(viteConfig);
	const { authToken, headers, org, project, release, bugtrackUrl, sourcemaps = { disable: false }, debug = false } = {
		...bugtrackConfig,
		sourcemaps: { ...bugtrackConfig.sourcemaps },
		release: { ...bugtrackConfig.release }
	};
	const bugtrackOptions = {
		token: authToken,
		org,
		url: bugtrackUrl,
		project: Array.isArray(project) ? void 0 : project,
		headers
	};
	const bugtrack = (0, _bugtrack_bundler_plugins_core.createBugTrackSDK)(bugtrackOptions);
	if (release?.name && release.create !== false) try {
		await bugtrack.release.create({
			orgVersion: release.name,
			project: Array.isArray(project) ? project.join(",") : project
		});
	} catch (error) {
		console.error("[BugTrack] Could not create release", error);
	}
	const { injectDebugIds, upload } = (0, _bugtrack_core.resolveSourceMapsFeatures)(sourcemaps);
	if (injectDebugIds && viteConfig.build.sourcemap !== false) {
		try {
			await bugtrack.sourcemap.inject({ directory: reactRouterConfig.buildDirectory });
		} catch (error) {
			console.error("[BugTrack] Could not inject debug ids", error);
		}
		if (upload) try {
			const uploadClients = Array.isArray(project) ? project.map((project) => (0, _bugtrack_bundler_plugins_core.createBugTrackSDK)({
				...bugtrackOptions,
				project
			})) : [bugtrack];
			for (const client of uploadClients) await client.sourcemap.upload({
				directory: reactRouterConfig.buildDirectory,
				release: release?.name || "undefined"
			});
		} catch (error) {
			console.error("[BugTrack] Could not upload sourcemaps", error);
		}
	}
	const deleteOption = sourcemaps?.delete;
	if (deleteOption !== true && !upload) return;
	const userFilesToDeleteAfterUpload = await sourcemaps?.filesToDeleteAfterUpload;
	const defaultFilesToDelete = [`${toGlobPath(reactRouterConfig.buildDirectory)}/**/*.map`];
	let updatedFilesToDeleteAfterUpload;
	if (deleteOption === true) updatedFilesToDeleteAfterUpload = [...defaultFilesToDelete, ...[userFilesToDeleteAfterUpload ?? []].flat()];
	else if (deleteOption === false) updatedFilesToDeleteAfterUpload = userFilesToDeleteAfterUpload;
	else if (typeof userFilesToDeleteAfterUpload !== "undefined") updatedFilesToDeleteAfterUpload = userFilesToDeleteAfterUpload;
	else if (viteConfig["bugtrackSdkEnabledSourceMaps"] === true) {
		updatedFilesToDeleteAfterUpload = defaultFilesToDelete;
		debug && console.info(`[BugTrack] Deleting the generated source maps after the upload: ${defaultFilesToDelete.join(", ")}`);
	}
	if (updatedFilesToDeleteAfterUpload) try {
		const filePathsToDelete = await (0, _bugtrack_bundler_plugins_core.globFiles)(updatedFilesToDeleteAfterUpload);
		if (debug) filePathsToDelete.forEach((filePathToDelete) => {
			console.info(`Deleting asset after upload: ${filePathToDelete}`);
		});
		await Promise.all(filePathsToDelete.map((filePathToDelete) => (0, node_fs_promises.rm)(filePathToDelete, { force: true }).catch((e) => {
			debug && console.debug(`An error occurred while attempting to delete asset: ${filePathToDelete}`, e);
		})));
	} catch (error) {
		console.error("Error deleting files after sourcemap upload:", error);
	}
};
exports.bugtrackOnBuildEnd = bugtrackOnBuildEnd;

//# sourceMappingURL=handleOnBuildEnd.js.map