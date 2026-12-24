import { patchEventHandler } from "../utils/patchEventHandler.js";
// src/runtime/plugins/handler-legacy.server.ts
var handler_legacy_server_default = ((nitroApp) => {
	nitroApp.h3App.handler = patchEventHandler(nitroApp.h3App.handler);
});
export { handler_legacy_server_default as default };
