import { GLOBAL_OBJ } from "@bugtrack/core";
import { setTunnelDefaults } from "@bugtrack/core/server";
import { TUNNEL_BASE_PATH_GLOBAL } from "../common/tunnel.js";
// src/nitro/tunnelPlugin.ts
/**
* Serves the managed tunnel under the app's base path on SolidStart v1 (Nitro v2). The runtime answers the requests.
* `withBugTrack` registers it.
*/
var tunnelPlugin_default = (() => {
	setTunnelDefaults({ basePath: GLOBAL_OBJ[TUNNEL_BASE_PATH_GLOBAL] });
});
export { tunnelPlugin_default as default };

//# sourceMappingURL=tunnelPlugin.js.map