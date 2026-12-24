import { GLOBAL_OBJ } from "@bugtrack/core";
import { RELEASE_GLOBAL } from "../common/release.js";
import { addReleaseMetaTag } from "./releaseMetaTag.js";
// src/nitro/releasePlugin.ts
/**
* Hands the release to the browser SDK through a `<meta>` tag in each page on SolidStart v1 (Nitro v2), so it stays
* out of the content-hashed client chunks. `withBugTrack` registers it.
*/
var releasePlugin_default = ((nitroApp) => {
	nitroApp.hooks.hook("beforeResponse", (event, response) => {
		const release = GLOBAL_OBJ[RELEASE_GLOBAL];
		if (!release) return;
		const contentType = event.node.res.getHeader("content-type");
		const body = addReleaseMetaTag(response.body, release, Array.isArray(contentType) ? contentType[0] : contentType?.toString());
		if (body !== response.body) {
			event.node.res.removeHeader("content-length");
			response.body = body;
		}
	});
});
export { releasePlugin_default as default };

//# sourceMappingURL=releasePlugin.js.map