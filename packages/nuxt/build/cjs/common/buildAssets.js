let _bugtrack_core = require("@bugtrack/core");
require("./tunnel.js");
// src/common/buildAssets.ts
/** Holds `app.buildAssetsDir`. Set by the generated client config plugin and server runtime-flags module. */
const NUXT_BUILD_ASSETS_DIR_GLOBAL = "__bugtrack_nuxt_build_assets_dir";
/** Holds `app.cdnURL`. Set by the generated client config plugin. */
const NUXT_CDN_URL_GLOBAL = "__bugtrack_nuxt_cdn_url";
/** Holds the paths of the files in `public/`, without `app.baseURL`. Set by the server runtime-flags module. */
const NUXT_PUBLIC_FILES_GLOBAL = "__bugtrack_nuxt_public_files";
const DEFAULT_BUILD_ASSETS_DIR = "/_nuxt/";
/**
* Returns `app.buildAssetsDir` with a leading and a trailing slash.
* Returns `undefined` for `/`, because there build output and routes share one path.
*/
function getNuxtBuildAssetsDir(buildAssetsDir = _bugtrack_core.GLOBAL_OBJ["__bugtrack_nuxt_build_assets_dir"] ?? DEFAULT_BUILD_ASSETS_DIR) {
	const dir = joinPath(buildAssetsDir);
	return dir === "/" ? void 0 : dir;
}
/** Returns `app.baseURL` + `app.buildAssetsDir`, the path prefix of build output requests to the server. */
function getNuxtBuildAssetsPath(baseURL = _bugtrack_core.GLOBAL_OBJ["__bugtrack_nuxt_base_path"] ?? "", buildAssetsDir) {
	const dir = getNuxtBuildAssetsDir(buildAssetsDir);
	return dir && joinPath(baseURL, dir);
}
/** Returns `app.cdnURL` (or `app.baseURL`) + `app.buildAssetsDir`, the URL prefix the browser loads build output from. */
function getNuxtPublicBuildAssetsUrl() {
	const cdnURL = _bugtrack_core.GLOBAL_OBJ[NUXT_CDN_URL_GLOBAL];
	const dir = getNuxtBuildAssetsDir();
	return cdnURL && dir ? `${cdnURL.replace(/\/+$/, "")}${dir}` : getNuxtBuildAssetsPath();
}
/** Returns the request paths of the files in `public/`, with `app.baseURL`. */
function getNuxtPublicFilePaths() {
	const basePath = joinPath(_bugtrack_core.GLOBAL_OBJ["__bugtrack_nuxt_base_path"] ?? "");
	return (_bugtrack_core.GLOBAL_OBJ["__bugtrack_nuxt_public_files"] ?? []).map((file) => `${basePath}${file.replace(/^\/+/, "")}`);
}
function joinPath(...segments) {
	return `/${segments.join("/")}/`.replace(/\/{2,}/g, "/");
}
exports.NUXT_BUILD_ASSETS_DIR_GLOBAL = NUXT_BUILD_ASSETS_DIR_GLOBAL;
exports.NUXT_CDN_URL_GLOBAL = NUXT_CDN_URL_GLOBAL;
exports.NUXT_PUBLIC_FILES_GLOBAL = NUXT_PUBLIC_FILES_GLOBAL;
exports.getNuxtBuildAssetsDir = getNuxtBuildAssetsDir;
exports.getNuxtBuildAssetsPath = getNuxtBuildAssetsPath;
exports.getNuxtPublicBuildAssetsUrl = getNuxtPublicBuildAssetsUrl;
exports.getNuxtPublicFilePaths = getNuxtPublicFilePaths;

//# sourceMappingURL=buildAssets.js.map