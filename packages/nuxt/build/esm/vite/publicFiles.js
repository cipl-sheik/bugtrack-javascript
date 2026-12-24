import { getLayerDirectories } from "@nuxt/kit";
import { isStaticAssetRequest } from "@bugtrack/core/server";
import * as fs from "node:fs";
import * as path from "node:path";
// src/vite/publicFiles.ts
/** Returns the paths of the files Nitro serves from its public asset dirs, without the client build. */
function getNitroPublicFilePaths(nitro, nuxt) {
	const clientBuildDir = path.resolve(nuxt.options.buildDir, "dist/client");
	return getPublicFilePaths(nitro.options.publicAssets.filter((asset) => !isInDirectory(path.resolve(asset.dir), clientBuildDir)), nuxt.options.app.baseURL);
}
/** Returns the paths of the files in the `public/` dirs of all layers, which the Vite server serves. */
function getLayerPublicFilePaths(nuxt) {
	return getPublicFilePaths(getLayerDirectories(nuxt).map((dirs) => ({ dir: dirs.public })), nuxt.options.app.baseURL);
}
/**
* Returns the URL paths of the files, without `app.baseURL`. Skips files the HTTP integration already ignores,
* so the user's `ignoreStaticAssets` option still applies to them.
*/
function getPublicFilePaths(publicDirs, baseURL) {
	return publicDirs.flatMap(({ dir, baseURL: dirURL }) => listFiles(path.resolve(dir)).map((file) => path.posix.join("/", dirURL ?? "", toUrlPath(path.relative(path.resolve(dir), file))))).filter((urlPath) => !isStaticAssetRequest(path.posix.join("/", baseURL, urlPath)));
}
/**
* Percent-encodes the file path the way a browser encodes the request path, because spans store the encoded path.
* `%`, `#` and `?` are part of the file name, so they are escaped before URL parsing.
*/
function toUrlPath(relativeFilePath) {
	const filePath = relativeFilePath.split(path.sep).join("/").replace(/[%#?]/g, encodeURIComponent);
	return new URL(filePath, "http://localhost/").pathname;
}
function listFiles(dir) {
	if (!fs.existsSync(dir)) return [];
	return fs.readdirSync(dir, {
		recursive: true,
		withFileTypes: true
	}).filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
}
/** Also true for the dir itself. */
function isInDirectory(file, dir) {
	const relativePath = path.relative(dir, file);
	return relativePath !== ".." && !relativePath.startsWith(`..${path.sep}`) && !path.isAbsolute(relativePath);
}
export { getLayerPublicFilePaths, getNitroPublicFilePaths };

//# sourceMappingURL=publicFiles.js.map