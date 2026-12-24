import { RELEASE_SERVER_TIMING_NAME } from "../../common/utils/releaseServerTiming.js";
// src/config/withBugTrackConfig/release.ts
/**
* Whether the release goes into the client bundles. A static export has no server to send it in a header, so it
* always does.
*/
function shouldInjectReleaseIntoClient(userNextConfig, userBugTrackOptions) {
	return userBugTrackOptions.release?.inject !== false || userNextConfig.output === "export";
}
/**
* Adds the release in a `Server-Timing` header to every response outside of `/_next/`, for the browser SDK to read
* from the document response when the release is not in the client bundles.
*
* Note: this mutates `userNextConfig`.
*/
function maybeAddReleaseServerTimingHeader(userNextConfig, userBugTrackOptions, releaseName) {
	if (!releaseName || shouldInjectReleaseIntoClient(userNextConfig, userBugTrackOptions)) return;
	const value = `${RELEASE_SERVER_TIMING_NAME};desc="${encodeURIComponent(releaseName)}"`;
	const originalHeaders = userNextConfig.headers;
	userNextConfig.headers = async () => [{
		source: "/:path((?!_next/).*)",
		locale: false,
		headers: [{
			key: "Server-Timing",
			value
		}]
	}, ...await originalHeaders?.() ?? []];
}
export { maybeAddReleaseServerTimingHeader, shouldInjectReleaseIntoClient };

//# sourceMappingURL=release.js.map