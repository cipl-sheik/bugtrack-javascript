import { useDatabase } from "nitropack/runtime";
import { databaseConfig } from "#bugtrack/database-config.mjs";
import { createDatabasePlugin } from "../utils/instrumentDatabase.js";
// src/runtime/plugins/database-legacy.server.ts
/**
* Nitro plugin that instruments database calls for Nuxt v3/v4 (Nitro v2)
*/
var database_legacy_server_default = (() => {
	createDatabasePlugin(useDatabase, databaseConfig);
});
export { database_legacy_server_default as default };
