const require_runtime = require("../_virtual/core/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let path = require("path");
path = require_runtime.__toESM(path);
// src/server/distDirRewriteFramesIntegration.ts
/**
* Rewrites stack frame paths from a custom `distDir`, so they match your uploaded source maps.
*/
const distDirRewriteFramesIntegration = (0, _bugtrack_core.defineIntegration)(({ distDirName }) => {
	const distDirAbsPath = path.resolve(distDirName).replace(/(\/|\\)$/, "");
	const SOURCEMAP_FILENAME_REGEX = new RegExp((0, _bugtrack_core.escapeStringForRegex)(distDirAbsPath));
	return {
		...(0, _bugtrack_core.rewriteFramesIntegration)({ iteratee: (frame) => {
			frame.filename = frame.filename?.replace(SOURCEMAP_FILENAME_REGEX, "app:///_next");
			return frame;
		} }),
		name: "DistDirRewriteFrames"
	};
});
exports.distDirRewriteFramesIntegration = distDirRewriteFramesIntegration;

//# sourceMappingURL=distDirRewriteFramesIntegration.js.map