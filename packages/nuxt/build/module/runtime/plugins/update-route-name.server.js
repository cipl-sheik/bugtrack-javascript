import { updateRouteBeforeResponse } from "../hooks/updateRouteBeforeResponse.js";
// src/runtime/plugins/update-route-name.server.ts
var update_route_name_server_default = ((nitroApp) => {
	nitroApp.hooks.hook("response", (_response, event) => updateRouteBeforeResponse(event));
});
export { update_route_name_server_default as default };
