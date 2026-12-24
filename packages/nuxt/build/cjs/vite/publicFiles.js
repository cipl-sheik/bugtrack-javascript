const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _nuxt_kit = require("@nuxt/kit");
let _bugtrack_core_server = require("@bugtrack/core/server");
let node_fs = require("node:fs");
let node_path = require("node:path");
node_fs = require_runtime.__toESM(node_fs);
node_path = require_runtime.__toESM(node_path);
// src/vite/publicFiles.ts
/** Returns the paths of the files Nitro serves from its public asset dirs, without the client build. */
function getNitroPublicFilePaths(nitro, nuxt) {
	const clientBuildDir = node_path.resolve(nuxt.options.buildDir, "dist/client");
	return getPublicFilePaths(nitro.options.publicAssets.filter((asset) => !isInDirectory(node_path.resolve(asset.dir), clientBuildDir)), nuxt.options.app.baseURL);
}
/** Returns the paths of the files in the `public/` dirs of all layers, which the Vite server serves. */
function getLayerPublicFilePaths(nuxt) {
	return getPublicFilePaths((0, _nuxt_kit.getLayerDirectories)(nuxt).map((dirs) => ({ dir: dirs.public })), nuxt.options.app.baseURL);
}
/**
* Returns the URL paths of the files, without `app.baseURL`. Skips files the HTTP integration already ignores,
* so the user's `ignoreStaticAssets` option still applies to them.
*/
function getPublicFilePaths(publicDirs, baseURL) {
	return publicDirs.flatMap(({ dir, baseURL: dirURL }) => listFiles(node_path.resolve(dir)).map((file) => node_path.posix.join("/", dirURL ?? "", toUrlPath(node_path.relative(node_path.resolve(dir), file))))).filter((urlPath) => !(0, _bugtrack_core_server.isStaticAssetRequest)(node_path.posix.join("/", baseURL, urlPath)));
}
/**
* Percent-encodes the file path the way a browser encodes the request path, because spans store the encoded path.
* `%`, `#` and `?` are part of the file name, so they are escaped before URL parsing.
*/
function toUrlPath(relativeFilePath) {
	const filePath = relativeFilePath.split(node_path.sep).join("/").replace(/[%#?]/g, encodeURIComponent);
	return new URL(filePath, "http://localhost/").pathname;
}
function listFiles(dir) {
	if (!node_fs.existsSync(dir)) return [];
	return node_fs.readdirSync(dir, {
		recursive: true,
		withFileTypes: true
	}).filter((entry) => entry.isFile()).map((entry) => node_path.join(entry.parentPath, entry.name));
}
/** Also true for the dir itself. */
function isInDirectory(file, dir) {
	const relativePath = node_path.relative(dir, file);
	return relativePath !== ".." && !relativePath.startsWith(`..${node_path.sep}`) && !node_path.isAbsolute(relativePath);
}
exports.getLayerPublicFilePaths = getLayerPublicFilePaths;
exports.getNitroPublicFilePaths = getNitroPublicFilePaths;

//# sourceMappingURL=publicFiles.js.map