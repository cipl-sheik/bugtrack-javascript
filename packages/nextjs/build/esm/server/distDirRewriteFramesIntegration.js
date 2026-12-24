import { defineIntegration, escapeStringForRegex, rewriteFramesIntegration } from "@bugtrack/core";
import * as path from "path";
// src/server/distDirRewriteFramesIntegration.ts
/**
* Rewrites stack frame paths from a custom `distDir`, so they match your uploaded source maps.
*/
const distDirRewriteFramesIntegration = defineIntegration(({ distDirName }) => {
	const distDirAbsPath = path.resolve(distDirName).replace(/(\/|\\)$/, "");
	const SOURCEMAP_FILENAME_REGEX = new RegExp(escapeStringForRegex(distDirAbsPath));
	return {
		...rewriteFramesIntegration({ iteratee: (frame) => {
			frame.filename = frame.filename?.replace(SOURCEMAP_FILENAME_REGEX, "app:///_next");
			return frame;
		} }),
		name: "DistDirRewriteFrames"
	};
});
export { distDirRewriteFramesIntegration };

//# sourceMappingURL=distDirRewriteFramesIntegration.js.map