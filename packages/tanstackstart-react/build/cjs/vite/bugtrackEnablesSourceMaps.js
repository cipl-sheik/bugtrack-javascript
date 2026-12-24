let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
// src/vite/bugtrackEnablesSourceMaps.ts
/**
* Whether BugTrack turns on source maps that the user did not set: when it can upload them, or when
* `sourcemaps.delete: false` keeps them for a manual upload.
*/
function bugtrackEnablesSourceMaps(options) {
	const { injectDebugIds, upload } = (0, _bugtrack_core.resolveSourceMapsFeatures)(options.sourcemaps);
	return upload && (0, _bugtrack_bundler_plugins_core.hasSourceMapUploadCredentials)(options) || options.sourcemaps?.delete === false && injectDebugIds;
}
exports.bugtrackEnablesSourceMaps = bugtrackEnablesSourceMaps;

//# sourceMappingURL=bugtrackEnablesSourceMaps.js.map