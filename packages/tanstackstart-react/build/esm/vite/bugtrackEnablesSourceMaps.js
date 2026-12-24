import { hasSourceMapUploadCredentials } from "@bugtrack/bundler-plugins/core";
import { resolveSourceMapsFeatures } from "@bugtrack/core";
// src/vite/bugtrackEnablesSourceMaps.ts
/**
* Whether BugTrack turns on source maps that the user did not set: when it can upload them, or when
* `sourcemaps.delete: false` keeps them for a manual upload.
*/
function bugtrackEnablesSourceMaps(options) {
	const { injectDebugIds, upload } = resolveSourceMapsFeatures(options.sourcemaps);
	return upload && hasSourceMapUploadCredentials(options) || options.sourcemaps?.delete === false && injectDebugIds;
}
export { bugtrackEnablesSourceMaps };

//# sourceMappingURL=bugtrackEnablesSourceMaps.js.map