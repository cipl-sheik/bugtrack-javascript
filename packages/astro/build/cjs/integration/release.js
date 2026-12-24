let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
const require_cloudflare = require("./cloudflare.js");
// src/integration/release.ts
const RELEASE_MODULE = "virtual:@bugtrack/astro/release";
const RESOLVED_RELEASE_MODULE = `\0${RELEASE_MODULE}`;
const RELEASE_IMPORT = `import "${RELEASE_MODULE}";\n`;
/**
* The release the integration gives the SDKs instead of the bundler plugin, unless `release.inject` is `false`.
*/
function getRuntimeRelease(release) {
	return release?.inject !== false ? (0, _bugtrack_bundler_plugins_core.resolveReleaseName)(release?.name) : void 0;
}
/**
* Sets the global the SDKs read the release from when `BugTrack.init` gets none. The integration puts it into the
* page HTML for the browser, so the release stays out of the content-hashed client chunks.
*/
function buildReleaseSnippet(release) {
	return `globalThis.BUGTRACK_RELEASE={id:${(0, _bugtrack_core.stringifyForCodeInjection)(release)}};`;
}
/**
* Sets the release global at the start of every server entry, before anything that could call `BugTrack.init`.
* It replaces the bundler plugin's release injection, which can't be turned off for the client build alone.
*/
function makeServerReleaseVitePlugin(release) {
	return {
		name: "bugtrack-astro-server-release",
		apply: "build",
		enforce: "post",
		resolveId: (id) => id === RELEASE_MODULE ? RESOLVED_RELEASE_MODULE : null,
		load: (id) => id === RESOLVED_RELEASE_MODULE ? buildReleaseSnippet(release) : null,
		transform(code, id, options) {
			if (!options?.ssr) return null;
			return this.getModuleInfo(id)?.isEntry || require_cloudflare.WORKER_ENTRY_IDS.some((entryId) => id.includes(entryId)) ? {
				code: RELEASE_IMPORT + code,
				map: null
			} : null;
		}
	};
}
exports.buildReleaseSnippet = buildReleaseSnippet;
exports.getRuntimeRelease = getRuntimeRelease;
exports.makeServerReleaseVitePlugin = makeServerReleaseVitePlugin;

//# sourceMappingURL=release.js.map