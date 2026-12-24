import { resolveReleaseName } from "@bugtrack/bundler-plugins/core";
import { stringifyForCodeInjection } from "@bugtrack/core";
// src/vite/release.ts
/**
* The release the SDK delivers at runtime instead of the bundler plugin injecting it into the startup chunks, whose
* content hashes would change with every release. Undefined when `release.inject` is `false` or there is no release.
*/
function getRuntimeRelease(options) {
	if (options.release?.inject === false) return;
	return resolveReleaseName(options.release?.name);
}
/** Sets the release where the server SDK reads it on `init`, the same way the bundler plugin does. */
function getServerReleaseCode(release) {
	return `globalThis.BUGTRACK_RELEASE = { id: ${stringifyForCodeInjection(release)} };\n`;
}
export { getRuntimeRelease, getServerReleaseCode };

//# sourceMappingURL=release.js.map