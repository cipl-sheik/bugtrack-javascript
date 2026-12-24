import { setTunnelDefaults } from "@bugtrack/core/server";
import { useRuntimeConfig } from "nitropack/runtime";
// src/runtime/plugins/tunnel-legacy.server.ts
/**
* Serves the managed tunnel under Nuxt's `app.baseURL` on Nuxt v3 and v4 (Nitro v2). The runtime answers the
* requests.
*/
var tunnel_legacy_server_default = (() => {
	setTunnelDefaults({ basePath: useRuntimeConfig().app?.baseURL });
});
export { tunnel_legacy_server_default as default };
