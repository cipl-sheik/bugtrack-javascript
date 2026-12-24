let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_tunnel = require("../common/tunnel.js");
// src/nitro/tunnelPlugin.ts
/**
* Serves the managed tunnel under the app's base path on SolidStart v1 (Nitro v2). The runtime answers the requests.
* `withBugTrack` registers it.
*/
var tunnelPlugin_default = (() => {
	(0, _bugtrack_core_server.setTunnelDefaults)({ basePath: _bugtrack_core.GLOBAL_OBJ[require_tunnel.TUNNEL_BASE_PATH_GLOBAL] });
});
module.exports = tunnelPlugin_default;

//# sourceMappingURL=tunnelPlugin.js.map