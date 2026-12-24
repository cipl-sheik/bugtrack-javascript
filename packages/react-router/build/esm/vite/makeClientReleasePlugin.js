import { generateReleaseInjectorCode, resolveReleaseName } from "@bugtrack/bundler-plugins/core";
import { stringifyForCodeInjection } from "@bugtrack/core";
import "./makeServerBuildCapturePlugin.js";
// src/vite/makeClientReleasePlugin.ts
const RELEASE_MODULE_ID = "virtual:bugtrack-react-router-release";
const RESOLVED_RELEASE_MODULE_ID = `\0${RELEASE_MODULE_ID}`;
/**
* The release that the server puts in the HTML documents for the browser SDK. `undefined` when the user turned off
* release injection, or when there is no release.
*/
function getClientRelease(options) {
	return options.release?.inject === false ? void 0 : resolveReleaseName(options.release?.name);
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
			return id === RESOLVED_RELEASE_MODULE_ID ? generateReleaseInjectorCode({
				release,
				injectBuildInformation: false
			}).code() : null;
		},
		transform(code, id, options) {
			if (!options?.ssr || !id.includes("virtual:react-router/server-build")) return null;
			return {
				code: `import ${JSON.stringify(RELEASE_MODULE_ID)};${code}
import { _INTERNAL_injectClientRelease as __bugtrackInjectClientRelease } from '@bugtrack/react-router';
__bugtrackInjectClientRelease(typeof entry === 'object' ? entry : undefined, ${stringifyForCodeInjection(release)});
`,
				map: null
			};
		}
	};
}
export { getClientRelease, makeClientReleasePlugin };

//# sourceMappingURL=makeClientReleasePlugin.js.map