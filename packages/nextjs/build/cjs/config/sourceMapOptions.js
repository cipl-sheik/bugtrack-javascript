let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
// src/config/sourceMapOptions.ts
/**
* Whether BugTrack turns source maps on that the user did not set: when it can upload them, or when
* `sourcemaps.delete: false` keeps them for a manual upload.
*
* @param uploadStepRuns Whether a build step runs that uploads and deletes the source maps.
*/
function bugtrackEnablesSourceMaps(options, uploadStepRuns) {
	const { sourcemaps } = options;
	const { injectDebugIds, upload } = (0, _bugtrack_core.resolveSourceMapsFeatures)(sourcemaps);
	return uploadStepRuns && upload && (0, _bugtrack_bundler_plugins_core.hasSourceMapUploadCredentials)(options) || sourcemaps?.delete === false && injectDebugIds;
}
const SDK_DELETES_SOURCE_MAPS_MESSAGE = "[@bugtrack/nextjs] Source maps will be deleted after the upload to BugTrack. To keep them, set `sourcemaps.delete: false` in `withBugTrackConfig()`. To neither generate nor upload source maps, set `sourcemaps.upload: false`.";
const sdkDeletesSourceMaps = /* @__PURE__ */ new WeakSet();
/**
* Makes the SDK delete the source maps after the upload when the user set neither `sourcemaps.delete`
* nor `sourcemaps.deleteSourcemapsAfterUpload`.
*/
function setSdkDeletesSourceMaps(options) {
	sdkDeletesSourceMaps.add(options);
}
/**
* Reads `sourcemaps.delete`. When it is unset, `sourcemaps.deleteSourcemapsAfterUpload` decides, and
* then `setSdkDeletesSourceMaps`.
*/
function getDeleteSourceMapsOption(options) {
	const { sourcemaps } = options;
	return sourcemaps?.delete ?? sourcemaps?.deleteSourcemapsAfterUpload ?? (sdkDeletesSourceMaps.has(options) || void 0);
}
/**
* The user's `filesToDeleteAfterUpload` replace the SDK's patterns. With `sourcemaps.delete: true` both apply.
*/
function mergeFilesToDeleteAfterUpload(defaultFiles, userFiles, userFilesReplaceDeletion) {
	if (userFiles === void 0) return defaultFiles;
	const userFilesArray = [userFiles].flat();
	return defaultFiles && !userFilesReplaceDeletion ? [...defaultFiles, ...userFilesArray] : userFilesArray;
}
/**
* `disable`, `upload` and `injectDebugIds` for the bundler plugin. `disable` is only ever the user's own value.
*/
function getSourceMapFeatureOptions(userSourcemaps, skipSourcemapsUpload) {
	if (skipSourcemapsUpload) return {
		upload: false,
		injectDebugIds: (0, _bugtrack_core.resolveSourceMapsFeatures)(userSourcemaps).injectDebugIds
	};
	const { disable, upload, injectDebugIds } = userSourcemaps ?? {};
	return {
		disable,
		upload,
		injectDebugIds
	};
}
exports.SDK_DELETES_SOURCE_MAPS_MESSAGE = SDK_DELETES_SOURCE_MAPS_MESSAGE;
exports.bugtrackEnablesSourceMaps = bugtrackEnablesSourceMaps;
exports.getDeleteSourceMapsOption = getDeleteSourceMapsOption;
exports.getSourceMapFeatureOptions = getSourceMapFeatureOptions;
exports.mergeFilesToDeleteAfterUpload = mergeFilesToDeleteAfterUpload;
exports.setSdkDeletesSourceMaps = setSdkDeletesSourceMaps;

//# sourceMappingURL=sourceMapOptions.js.map