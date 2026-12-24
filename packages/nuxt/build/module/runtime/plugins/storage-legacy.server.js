import { useStorage } from "nitropack/runtime";
import { userStorageMounts } from "#bugtrack/storage-config.mjs";
import { createStoragePlugin } from "../utils/instrumentStorage.js";
// src/runtime/plugins/storage-legacy.server.ts
/**
* Nitro plugin that instruments storage driver calls for Nuxt v3/v4 (Nitro v2)
*/
var storage_legacy_server_default = ((_nitroApp) => {
	createStoragePlugin(useStorage, userStorageMounts);
});
export { storage_legacy_server_default as default };
