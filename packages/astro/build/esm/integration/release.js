import { resolveReleaseName } from "@bugtrack/bundler-plugins/core";
import { stringifyForCodeInjection } from "@bugtrack/core";
import { WORKER_ENTRY_IDS } from "./cloudflare.js";
// src/integration/release.ts
const RELEASE_MODULE = "virtual:@bugtrack/astro/release";
const RESOLVED_RELEASE_MODULE = `\0${RELEASE_MODULE}`;
const RELEASE_IMPORT = `import "${RELEASE_MODULE}";\n`;
/**
* The release the integration gives the SDKs instead of the bundler plugin, unless `release.inject` is `false`.
*/
function getRuntimeRelease(release) {
	return release?.inject !== false ? resolveReleaseName(release?.name) : void 0;
}
/**
* Sets the global the SDKs read the release from when `BugTrack.init` gets none. The integration puts it into the
* page HTML for the browser, so the release stays out of the content-hashed client chunks.
*/
function buildReleaseSnippet(release) {
	return `globalThis.BUGTRACK_RELEASE={id:${stringifyForCodeInjection(release)}};`;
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
			return this.getModuleInfo(id)?.isEntry || WORKER_ENTRY_IDS.some((entryId) => id.includes(entryId)) ? {
				code: RELEASE_IMPORT + code,
				map: null
			} : null;
		}
	};
}
export { buildReleaseSnippet, getRuntimeRelease, makeServerReleaseVitePlugin };

//# sourceMappingURL=release.js.map