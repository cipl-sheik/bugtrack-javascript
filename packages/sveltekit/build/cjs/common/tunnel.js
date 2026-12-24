let _bugtrack_core = require("@bugtrack/core");
// src/common/tunnel.ts
/** Set by `bugtrackSvelteKit()` to the app's `paths.base`. */
const TUNNEL_BASE_PATH_GLOBAL = "__bugtrack_sveltekit_base_path";
/**
* Returns the app's `paths.base`, once a module `bugtrackSvelteKit()` prepends it to has loaded.
*/
function getTunnelBasePath() {
	return _bugtrack_core.GLOBAL_OBJ[TUNNEL_BASE_PATH_GLOBAL];
}
/**
* Sends to the managed tunnel under the app's base path, which SvelteKit requires for every request it handles.
* A `basePath` the user set wins.
*/
function applyTunnelBasePath(options) {
	options.tunnel = (0, _bugtrack_core.applyBrowserTunnelDefaults)(options.tunnel, { basePath: getTunnelBasePath() });
}
exports.TUNNEL_BASE_PATH_GLOBAL = TUNNEL_BASE_PATH_GLOBAL;
exports.applyTunnelBasePath = applyTunnelBasePath;
exports.getTunnelBasePath = getTunnelBasePath;

//# sourceMappingURL=tunnel.js.map