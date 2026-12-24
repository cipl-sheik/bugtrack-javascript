let node_url = require("node:url");
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
// src/vite/release.ts
/**
* The release that the server hands to the browser SDK through the page, instead of the build plugin writing it into
* the client chunks, where it would change their content hashes on every release.
*
* `undefined` when the build plugin would not inject a release either.
*/
function getRuntimeRelease(options) {
	if (process.env.NODE_ENV === "development" || (0, _bugtrack_core.resolveSourceMapsFeatures)(options.sourcemaps).legacyDisable === true || options.release?.inject === false) return;
	return (0, _bugtrack_bundler_plugins_core.resolveReleaseName)(options.release?.name);
}
/** Resolves a Nitro runtime file that ships in `build/{esm,cjs}/nitro`. */
function getNitroRuntimeFilePath(fileName) {
	const moduleUrl = require("url").pathToFileURL(__filename).href;
	const url = new URL(`../nitro/${fileName}`, moduleUrl);
	return url.protocol === "file:" ? (0, node_url.fileURLToPath)(url) : url.pathname;
}
exports.getNitroRuntimeFilePath = getNitroRuntimeFilePath;
exports.getRuntimeRelease = getRuntimeRelease;

//# sourceMappingURL=release.js.map