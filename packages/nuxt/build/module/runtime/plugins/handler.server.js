import { patchEventHandler } from "../utils/patchEventHandler.js";
// src/runtime/plugins/handler.server.ts
/**
* This plugin patches the h3 event handler for Nuxt v5+ (Nitro v3+).
*/
var handler_server_default = ((nitroApp) => {
	if (nitroApp?.h3?.handler) nitroApp.h3.handler = patchEventHandler(nitroApp.h3.handler);
});
export { handler_server_default as default };
