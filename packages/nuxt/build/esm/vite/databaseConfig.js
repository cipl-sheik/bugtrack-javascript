import { addNitroPlugin, createResolver } from "@nuxt/kit";
import { consoleSandbox, stringifyForCodeInjection } from "@bugtrack/core";
import { addServerTemplate } from "../vendor/server-template.js";
// src/vite/databaseConfig.ts
const DATABASE_CONFIG_TEMPLATE = "#bugtrack/database-config.mjs";
/**
* Sets up the database instrumentation.
*/
function addDatabaseInstrumentation(nitro, isLegacyNitro, moduleOptions) {
	if (!nitro.experimental?.database) {
		moduleOptions?.debug && consoleSandbox(() => {
			console.log("[BugTrack] [Nitro Database Plugin]: No database configuration found. Skipping database instrumentation.");
		});
		return;
	}
	/**
	* This is a different option than the one in `experimental.database`, this configures multiple database instances.
	* keys represent database names to be passed to `useDatabase(name?)`.
	* We also use the config to populate database span attributes.
	* https://nitro.build/guide/database#configuration
	*/
	const databaseConfig = nitro.database || { default: {} };
	addServerTemplate({
		filename: DATABASE_CONFIG_TEMPLATE,
		getContents: () => getDatabaseConfigModule(databaseConfig)
	});
	if (isLegacyNitro) addNitroPlugin(createResolver(import.meta.url).resolve("./runtime/plugins/database-legacy.server"));
	else addNitroPlugin(createResolver(import.meta.url).resolve("./runtime/plugins/database.server"));
}
/**
* Leaves the databases with the given db0 connector out of the database instrumentation of this Nitro build.
*/
function skipDatabaseInstrumentation(nitro, connector) {
	if (!nitro.options.virtual[DATABASE_CONFIG_TEMPLATE]) return;
	const databaseConfig = Object.fromEntries(Object.entries(nitro.options.database ?? {}).filter(([, config]) => config.connector !== connector));
	nitro.options.virtual[DATABASE_CONFIG_TEMPLATE] = () => getDatabaseConfigModule(databaseConfig);
}
function getDatabaseConfigModule(databaseConfig) {
	return `export const databaseConfig = ${stringifyForCodeInjection(databaseConfig)};`;
}
export { addDatabaseInstrumentation, skipDatabaseInstrumentation };

//# sourceMappingURL=databaseConfig.js.map