import { GLOBAL_OBJ, basename, defineIntegration, escapeStringForRegex, join, rewriteFramesIntegration as rewriteFramesIntegration$1 } from "@bugtrack/core";
// src/server-common/integrations/rewriteFramesIntegration.ts
const customRewriteFramesIntegration = ((options) => {
	return rewriteFramesIntegration$1({
		iteratee: rewriteFramesIteratee,
		...options
	});
});
/**
* Rewrites server stack frame paths, so they match the source maps the SvelteKit SDK uploads.
*/
const rewriteFramesIntegration = defineIntegration(customRewriteFramesIntegration);
/**
* A custom iteratee function for the `RewriteFrames` integration.
*
* Does the same as the default iteratee, but also removes the `module` property from the
* frame to improve issue grouping.
*
* For some reason, our stack trace processing pipeline isn't able to resolve the bundled
* module name to the original file name correctly, leading to individual error groups for
* each module. Removing the `module` field makes the grouping algorithm fall back to the
* `filename` field, which is correctly resolved and hence grouping works as expected.
*
* Exported for tests only.
*/
function rewriteFramesIteratee(frame) {
	if (!frame.filename) return frame;
	const svelteKitBuildOutDir = GLOBAL_OBJ.__bugtrack_sveltekit_output_dir;
	const prefix = "app:///";
	const isWindowsFrame = /^[a-zA-Z]:\\/.test(frame.filename);
	const startsWithSlash = /^\//.test(frame.filename);
	if (isWindowsFrame || startsWithSlash) {
		const filename = isWindowsFrame ? frame.filename.replace(/^[a-zA-Z]:/, "").replace(/\\/g, "/") : frame.filename;
		let strippedFilename;
		if (svelteKitBuildOutDir) strippedFilename = filename.replace(new RegExp(`^.*${escapeStringForRegex(join(svelteKitBuildOutDir, "server"))}/`), "");
		else strippedFilename = basename(filename);
		frame.filename = `${prefix}${strippedFilename}`;
	} else if (isAppRelativeSourceFrame(frame.filename)) {
		frame.filename = `${prefix}${frame.filename.replace(/^\.\//, "")}`;
		frame.in_app = true;
	}
	delete frame.module;
	return frame;
}
/**
* Whether a (non-absolute) frame filename is an app-relative source path like `src/routes/+page.ts`,
* as opposed to a dependency or a Node built-in. Excludes `node_modules` and any scheme/drive prefix
* (e.g. `node:`, `data:`, `C:/`).
*/
function isAppRelativeSourceFrame(filename) {
	return !filename.includes("node_modules/") && !/^[a-zA-Z][a-zA-Z0-9.+-]*:/.test(filename);
}
export { customRewriteFramesIntegration, rewriteFramesIntegration, rewriteFramesIteratee };

//# sourceMappingURL=rewriteFramesIntegration.js.map