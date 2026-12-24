let _bugtrack_react = require("@bugtrack/react");
const require_releaseServerTiming = require("../common/utils/releaseServerTiming.js");
// src/client/release.ts
/**
* Reads the release from the `Server-Timing` header of the document response, which `withBugTrackConfig` adds with
* `release.inject: false`.
*/
function getServerTimingRelease() {
	const description = (_bugtrack_react.WINDOW.performance?.getEntriesByType?.("navigation")[0])?.serverTiming?.find((entry) => entry.name === require_releaseServerTiming.RELEASE_SERVER_TIMING_NAME)?.description;
	if (!description) return;
	try {
		return decodeURIComponent(description);
	} catch {
		return;
	}
}
exports.getServerTimingRelease = getServerTimingRelease;

//# sourceMappingURL=release.js.map