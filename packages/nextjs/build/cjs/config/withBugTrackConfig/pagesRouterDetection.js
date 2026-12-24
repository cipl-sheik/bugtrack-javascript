const require_runtime = require("../../_virtual/core/_rolldown/runtime.js");
let fs = require("fs");
let path = require("path");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/config/withBugTrackConfig/pagesRouterDetection.ts
/**
* Whether the project has an `app` directory and no page files outside `pages/api`.
*
* A false positive would silently drop Pages Router navigation spans, so any file outside `pages/api` counts as a
* page (covers custom `pageExtensions` and `_app`/`_document`), and no `app` directory means `false`.
*/
function hasOnlyAppRouterPages(projectDir) {
	if (!["app", path.join("src", "app")].some((dir) => isDirectory(path.join(projectDir, dir)))) return false;
	return ["pages", path.join("src", "pages")].every((dir) => !containsNonApiPages(path.join(projectDir, dir)));
}
function containsNonApiPages(pagesDir) {
	if (!isDirectory(pagesDir)) return false;
	return fs.readdirSync(pagesDir).some((entry) => entry !== "api");
}
function isDirectory(dir) {
	try {
		return fs.statSync(dir).isDirectory();
	} catch {
		return false;
	}
}
exports.hasOnlyAppRouterPages = hasOnlyAppRouterPages;

//# sourceMappingURL=pagesRouterDetection.js.map