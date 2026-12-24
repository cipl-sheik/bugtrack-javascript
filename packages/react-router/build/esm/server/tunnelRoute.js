import { setTunnelDefaults } from "@bugtrack/core/server";
// src/server/tunnelRoute.ts
/**
* Serves the managed tunnel under the app's `basename`, which React Router leaves in the request URL.
* `bugtrackReactRouter()` calls it from the server build.
*
* @param basename The app's `basename`.
*/
function setTunnelBasePath(basename) {
	setTunnelDefaults({ basePath: basename });
}
export { setTunnelBasePath };

//# sourceMappingURL=tunnelRoute.js.map