import { GLOBAL_OBJ, applyBrowserTunnelDefaults } from "@bugtrack/core";
// src/common/tunnel.ts
/**
* Holds `app.baseURL`. Set by the generated client config plugin (runtime value) and server runtime-flags module
* (build-time value).
*/
const NUXT_BASE_PATH_GLOBAL = "__bugtrack_nuxt_base_path";
/**
* Serves the managed tunnel under the app's `app.baseURL`, which a proxy in front of the app may be the only path
* forwarded to it. It's read from runtime config, so a `NUXT_APP_BASE_URL` set at runtime is honoured too.
* A `basePath` the user set wins.
*/
function applyNuxtTunnelBasePath(options) {
	const basePath = GLOBAL_OBJ[NUXT_BASE_PATH_GLOBAL];
	options.tunnel = applyBrowserTunnelDefaults(options.tunnel, { basePath });
}
export { NUXT_BASE_PATH_GLOBAL, applyNuxtTunnelBasePath };

//# sourceMappingURL=tunnel.js.map