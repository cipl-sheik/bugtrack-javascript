let _bugtrack_core = require("@bugtrack/core");
const require_release = require("../common/release.js");
const require_releaseMetaTag = require("./releaseMetaTag.js");
// src/nitro/releasePlugin.ts
/**
* Hands the release to the browser SDK through a `<meta>` tag in each page on SolidStart v1 (Nitro v2), so it stays
* out of the content-hashed client chunks. `withBugTrack` registers it.
*/
var releasePlugin_default = ((nitroApp) => {
	nitroApp.hooks.hook("beforeResponse", (event, response) => {
		const release = _bugtrack_core.GLOBAL_OBJ[require_release.RELEASE_GLOBAL];
		if (!release) return;
		const contentType = event.node.res.getHeader("content-type");
		const body = require_releaseMetaTag.addReleaseMetaTag(response.body, release, Array.isArray(contentType) ? contentType[0] : contentType?.toString());
		if (body !== response.body) {
			event.node.res.removeHeader("content-length");
			response.body = body;
		}
	});
});
module.exports = releasePlugin_default;

//# sourceMappingURL=releasePlugin.js.map