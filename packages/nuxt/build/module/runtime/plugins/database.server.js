import { useDatabase } from "nitro/database";
import { databaseConfig } from "#bugtrack/database-config.mjs";
import { createDatabasePlugin } from "../utils/instrumentDatabase.js";
// src/runtime/plugins/database.server.ts
/**
* Nitro plugin that instruments database calls for Nuxt v5+ (Nitro v3+)
*/
var database_server_default = (() => {
	createDatabasePlugin(useDatabase, databaseConfig);
});
export { database_server_default as default };
