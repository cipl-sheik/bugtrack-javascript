let _nuxt_kit = require("@nuxt/kit");
let _bugtrack_core = require("@bugtrack/core");
const require_server_template = require("../vendor/server-template.js");
// src/vite/databaseConfig.ts
const DATABASE_CONFIG_TEMPLATE = "#bugtrack/database-config.mjs";
/**
* Sets up the database instrumentation.
*/
function addDatabaseInstrumentation(nitro, isLegacyNitro, moduleOptions) {
	if (!nitro.experimental?.database) {
		moduleOptions?.debug && (0, _bugtrack_core.consoleSandbox)(() => {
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
	require_server_template.addServerTemplate({
		filename: DATABASE_CONFIG_TEMPLATE,
		getContents: () => getDatabaseConfigModule(databaseConfig)
	});
	if (isLegacyNitro) (0, _nuxt_kit.addNitroPlugin)((0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href).resolve("./runtime/plugins/database-legacy.server"));
	else (0, _nuxt_kit.addNitroPlugin)((0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href).resolve("./runtime/plugins/database.server"));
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
	return `export const databaseConfig = ${(0, _bugtrack_core.stringifyForCodeInjection)(databaseConfig)};`;
}
exports.addDatabaseInstrumentation = addDatabaseInstrumentation;
exports.skipDatabaseInstrumentation = skipDatabaseInstrumentation;

//# sourceMappingURL=databaseConfig.js.map