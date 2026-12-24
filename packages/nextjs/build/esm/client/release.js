import { WINDOW } from "@bugtrack/react";
import { RELEASE_SERVER_TIMING_NAME } from "../common/utils/releaseServerTiming.js";
// src/client/release.ts
/**
* Reads the release from the `Server-Timing` header of the document response, which `withBugTrackConfig` adds with
* `release.inject: false`.
*/
function getServerTimingRelease() {
	const description = (WINDOW.performance?.getEntriesByType?.("navigation")[0])?.serverTiming?.find((entry) => entry.name === RELEASE_SERVER_TIMING_NAME)?.description;
	if (!description) return;
	try {
		return decodeURIComponent(description);
	} catch {
		return;
	}
}
export { getServerTimingRelease };

//# sourceMappingURL=release.js.map