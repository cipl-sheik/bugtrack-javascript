import { updateRouteBeforeResponse } from "../hooks/updateRouteBeforeResponse.js";
// src/runtime/plugins/update-route-name-legacy.server.ts
var update_route_name_legacy_server_default = ((nitroApp) => {
	nitroApp.hooks.hook("beforeResponse", updateRouteBeforeResponse);
});
export { update_route_name_legacy_server_default as default };
