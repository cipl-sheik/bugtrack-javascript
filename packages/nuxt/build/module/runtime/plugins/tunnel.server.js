import { setTunnelDefaults } from "@bugtrack/core/server";
import { useRuntimeConfig } from "nitro/runtime-config";
// src/runtime/plugins/tunnel.server.ts
/**
* Serves the managed tunnel under Nuxt's `app.baseURL` on Nuxt v5+ (Nitro v3+). The runtime answers the requests.
*/
var tunnel_server_default = (() => {
	setTunnelDefaults({ basePath: useRuntimeConfig().app?.baseURL });
});
export { tunnel_server_default as default };
