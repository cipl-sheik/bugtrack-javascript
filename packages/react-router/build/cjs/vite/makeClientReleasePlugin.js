let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
require("./makeServerBuildCapturePlugin.js");
// src/vite/makeClientReleasePlugin.ts
const RELEASE_MODULE_ID = "virtual:bugtrack-react-router-release";
const RESOLVED_RELEASE_MODULE_ID = `\0${RELEASE_MODULE_ID}`;
/**
* The release that the server puts in the HTML documents for the browser SDK. `undefined` when the user turned off
* release injection, or when there is no release.
*/
function getClientRelease(options) {
	return options.release?.inject === false ? void 0 : (0, _bugtrack_bundler_plugins_core.resolveReleaseName)(options.release?.name);
}
/**
* Has the server build put the release in a meta tag of every HTML document it renders, so the release does not have
* to be in the content-hashed client chunks. The bundler plugin injects the release into no chunk, so the server build
* also sets `BUGTRACK_RELEASE` itself.
*/
function makeClientReleasePlugin(release) {
	return {
		name: "bugtrack-react-router-client-release",
		enforce: "post",
		resolveId(id) {
			return id === RELEASE_MODULE_ID ? RESOLVED_RELEASE_MODULE_ID : null;
		},
		load(id) {
			return id === RESOLVED_RELEASE_MODULE_ID ? (0, _bugtrack_bundler_plugins_core.generateReleaseInjectorCode)({
				release,
				injectBuildInformation: false
			}).code() : null;
		},
		transform(code, id, options) {
			if (!options?.ssr || !id.includes("virtual:react-router/server-build")) return null;
			return {
				code: `import ${JSON.stringify(RELEASE_MODULE_ID)};${code}
import { _INTERNAL_injectClientRelease as __bugtrackInjectClientRelease } from '@bugtrack/react-router';
__bugtrackInjectClientRelease(typeof entry === 'object' ? entry : undefined, ${(0, _bugtrack_core.stringifyForCodeInjection)(release)});
`,
				map: null
			};
		}
	};
}
exports.getClientRelease = getClientRelease;
exports.makeClientReleasePlugin = makeClientReleasePlugin;

//# sourceMappingURL=makeClientReleasePlugin.js.map