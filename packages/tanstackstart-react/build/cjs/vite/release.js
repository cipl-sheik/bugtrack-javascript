let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
// src/vite/release.ts
/**
* The release the SDK delivers at runtime instead of the bundler plugin injecting it into the startup chunks, whose
* content hashes would change with every release. Undefined when `release.inject` is `false` or there is no release.
*/
function getRuntimeRelease(options) {
	if (options.release?.inject === false) return;
	return (0, _bugtrack_bundler_plugins_core.resolveReleaseName)(options.release?.name);
}
/** Sets the release where the server SDK reads it on `init`, the same way the bundler plugin does. */
function getServerReleaseCode(release) {
	return `globalThis.BUGTRACK_RELEASE = { id: ${(0, _bugtrack_core.stringifyForCodeInjection)(release)} };\n`;
}
exports.getRuntimeRelease = getRuntimeRelease;
exports.getServerReleaseCode = getServerReleaseCode;

//# sourceMappingURL=release.js.map