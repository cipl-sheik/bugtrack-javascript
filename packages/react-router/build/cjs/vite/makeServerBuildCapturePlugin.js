const require_serverBuild = require("../server/serverBuild.js");
// src/vite/makeServerBuildCapturePlugin.ts
const SERVER_BUILD_MODULE_ID = "virtual:react-router/server-build";
/**
* A BugTrack plugin for React Router to capture the server build for middleware name resolution.
*/
function makeServerBuildCapturePlugin() {
	return {
		name: "bugtrack-react-router-server-build-capture",
		enforce: "post",
		transform(code, id, options) {
			if (!options?.ssr) return null;
			if (!id.includes("virtual:react-router/server-build")) return null;
			return {
				code: `${code}
if (typeof globalThis !== 'undefined' && typeof globalThis["${require_serverBuild.GLOBAL_KEY}"] === 'function') {
  globalThis["${require_serverBuild.GLOBAL_KEY}"]({ routes, prerender: typeof prerender !== 'undefined' ? prerender : undefined });
}
`,
				map: null
			};
		}
	};
}
exports.SERVER_BUILD_MODULE_ID = SERVER_BUILD_MODULE_ID;
exports.makeServerBuildCapturePlugin = makeServerBuildCapturePlugin;

//# sourceMappingURL=makeServerBuildCapturePlugin.js.map