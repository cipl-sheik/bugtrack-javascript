let _nuxt_kit = require("@nuxt/kit");
const require_server_template = require("../vendor/server-template.js");
let _bugtrack_core = require("@bugtrack/core");
const require_utils = require("./utils.js");
// src/vite/storageConfig.ts
const NITRO_CACHE_VIRTUAL_MODULE_ID = "#nitro/virtual/cache";
const CREATE_CACHE_STORAGE_EXPORT = "export const createCacheStorage =";
/**
* Prepares the storage config export to be used in the runtime storage instrumentation.
*/
function addStorageInstrumentation(nuxt, isLegacyNitro) {
	const moduleDirResolver = (0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href);
	const userStorageMounts = Object.keys(nuxt.options.nitro.storage || {});
	require_server_template.addServerTemplate({
		filename: "#bugtrack/storage-config.mjs",
		getContents: () => {
			return `export const userStorageMounts = ${(0, _bugtrack_core.stringifyForCodeInjection)(userStorageMounts)};`;
		}
	});
	if (isLegacyNitro) (0, _nuxt_kit.addNitroPlugin)(moduleDirResolver.resolve("./runtime/plugins/storage-legacy.server"));
	else (0, _nuxt_kit.addNitroPlugin)(moduleDirResolver.resolve("./runtime/plugins/storage.server"));
}
/**
* Instruments the storage behind Nitro v3's cached functions and handlers.
*
* Nitro v3 creates that storage in the `#nitro/virtual/cache` module, which is generated at build time and
* can't be reached at runtime, so the module's `createCacheStorage` export is wrapped while bundling.
*/
function addCacheStorageInstrumentation(nitro) {
	require_utils.addNitroBuildPlugin(nitro, () => cacheStorageInstrumentationPlugin(nitro));
}
function cacheStorageInstrumentationPlugin(nitro) {
	const instrumentStoragePath = (0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href).resolve("./runtime/utils/instrumentStorage");
	return {
		name: "bugtrack-nuxt-cache-storage-instrumentation",
		transform(code, id) {
			if (id !== NITRO_CACHE_VIRTUAL_MODULE_ID || !code.includes(CREATE_CACHE_STORAGE_EXPORT)) return null;
			const driverName = nitro.options.cache?.driver ?? "memory";
			return {
				code: `import { instrumentCacheStorage } from ${JSON.stringify(instrumentStoragePath)};
${code.replace(CREATE_CACHE_STORAGE_EXPORT, "const createUninstrumentedCacheStorage =")}
export const createCacheStorage = () => instrumentCacheStorage(createUninstrumentedCacheStorage(), ${JSON.stringify(driverName)});
`,
				map: null
			};
		}
	};
}
exports.addCacheStorageInstrumentation = addCacheStorageInstrumentation;
exports.addStorageInstrumentation = addStorageInstrumentation;

//# sourceMappingURL=storageConfig.js.map