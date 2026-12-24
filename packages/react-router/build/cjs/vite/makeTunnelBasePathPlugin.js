require("./makeServerBuildCapturePlugin.js");
// src/vite/makeTunnelBasePathPlugin.ts
/**
* Passes the app's `basename` from the server build to the managed tunnel, which serves under it. Only applies when
* `serveTunnelIntegration` is set up.
*/
function makeTunnelBasePathPlugin() {
	return {
		name: "bugtrack-react-router-tunnel-base-path",
		enforce: "post",
		transform(code, id, options) {
			if (!options?.ssr || !id.includes("virtual:react-router/server-build")) return null;
			return {
				code: `${code}
import { setTunnelBasePath as __bugtrackSetTunnelBasePath } from '@bugtrack/react-router';
__bugtrackSetTunnelBasePath(typeof basename === 'string' ? basename : undefined);
`,
				map: null
			};
		}
	};
}
exports.makeTunnelBasePathPlugin = makeTunnelBasePathPlugin;

//# sourceMappingURL=makeTunnelBasePathPlugin.js.map