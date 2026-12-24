const require_releaseMetaTag = require("./releaseMetaTag.js");
// src/nitro/releaseMiddleware.ts
/**
* Hands the release to the browser SDK through a `<meta>` tag in each page on SolidStart 2 (Nitro v3), so it stays
* out of the content-hashed client chunks. `bugtrackSolidStart` registers it as a Nitro middleware and defines the
* release for the server environments.
*/
async function bugtrackReleaseMiddleware(_event, next) {
	const response = await next();
	const release = typeof __BUGTRACK_SOLIDSTART_RELEASE__ !== "undefined" ? __BUGTRACK_SOLIDSTART_RELEASE__ : void 0;
	return release && response instanceof Response ? require_releaseMetaTag.addReleaseMetaTag(response, release, void 0) : response;
}
module.exports = bugtrackReleaseMiddleware;

//# sourceMappingURL=releaseMiddleware.js.map