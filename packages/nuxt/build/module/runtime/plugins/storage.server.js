import { useStorage } from "nitro/storage";
import { userStorageMounts } from "#bugtrack/storage-config.mjs";
import { createStoragePlugin } from "../utils/instrumentStorage.js";
// src/runtime/plugins/storage.server.ts
/**
* Nitro plugin that instruments storage driver calls for Nuxt v5+ (Nitro v3+)
*/
var storage_server_default = ((_nitroApp) => {
	createStoragePlugin(useStorage, userStorageMounts);
});
export { storage_server_default as default };
