import { fileURLToPath } from "node:url";
import { resolveReleaseName } from "@bugtrack/bundler-plugins/core";
import { resolveSourceMapsFeatures } from "@bugtrack/core";
// src/vite/release.ts
/**
* The release that the server hands to the browser SDK through the page, instead of the build plugin writing it into
* the client chunks, where it would change their content hashes on every release.
*
* `undefined` when the build plugin would not inject a release either.
*/
function getRuntimeRelease(options) {
	if (process.env.NODE_ENV === "development" || resolveSourceMapsFeatures(options.sourcemaps).legacyDisable === true || options.release?.inject === false) return;
	return resolveReleaseName(options.release?.name);
}
/** Resolves a Nitro runtime file that ships in `build/{esm,cjs}/nitro`. */
function getNitroRuntimeFilePath(fileName) {
	const moduleUrl = import.meta.url;
	const url = new URL(`../nitro/${fileName}`, moduleUrl);
	return url.protocol === "file:" ? fileURLToPath(url) : url.pathname;
}
export { getNitroRuntimeFilePath, getRuntimeRelease };

//# sourceMappingURL=release.js.map