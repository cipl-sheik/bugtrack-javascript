import { DB_NAMESPACE, SERVER_ADDRESS, SERVER_PORT } from "@bugtrack/conventions/attributes";
// src/runtime/utils/database-span-data.ts
/**
* Extracts span attributes from the database configuration.
*/
function getDatabaseSpanData(config) {
	try {
		if (!config?.connector) return { [DB_NAMESPACE]: "db.sqlite" };
		if (config.connector === "postgresql" || config.connector === "mysql2") return {
			[SERVER_ADDRESS]: config.options?.host,
			[SERVER_PORT]: config.options?.port
		};
		if (config.connector === "pglite") return { [DB_NAMESPACE]: config.options?.dataDir };
		if ([
			"better-sqlite3",
			"bun",
			"bun-sqlite",
			"node-sqlite",
			"sqlite",
			"sqlite3"
		].includes(config.connector)) return { [DB_NAMESPACE]: `${config.options?.name ?? "db"}.sqlite` };
		return {};
	} catch {
		return {};
	}
}
export { getDatabaseSpanData };
