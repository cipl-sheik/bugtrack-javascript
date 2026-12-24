import { addNitroPlugin, createResolver } from "@nuxt/kit";
import { addServerTemplate } from "../vendor/server-template.js";
import { stringifyForCodeInjection } from "@bugtrack/core";
import { addNitroBuildPlugin } from "./utils.js";
// src/vite/storageConfig.ts
const NITRO_CACHE_VIRTUAL_MODULE_ID = "#nitro/virtual/cache";
const CREATE_CACHE_STORAGE_EXPORT = "export const createCacheStorage =";
/**
* Prepares the storage config export to be used in the runtime storage instrumentation.
*/
function addStorageInstrumentation(nuxt, isLegacyNitro) {
	const moduleDirResolver = createResolver(import.meta.url);
	const userStorageMounts = Object.keys(nuxt.options.nitro.storage || {});
	addServerTemplate({
		filename: "#bugtrack/storage-config.mjs",
		getContents: () => {
			return `export const userStorageMounts = ${stringifyForCodeInjection(userStorageMounts)};`;
		}
	});
	if (isLegacyNitro) addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/storage-legacy.server"));
	else addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/storage.server"));
}
/**
* Instruments the storage behind Nitro v3's cached functions and handlers.
*
* Nitro v3 creates that storage in the `#nitro/virtual/cache` module, which is generated at build time and
* can't be reached at runtime, so the module's `createCacheStorage` export is wrapped while bundling.
*/
function addCacheStorageInstrumentation(nitro) {
	addNitroBuildPlugin(nitro, () => cacheStorageInstrumentationPlugin(nitro));
}
function cacheStorageInstrumentationPlugin(nitro) {
	const instrumentStoragePath = createResolver(import.meta.url).resolve("./runtime/utils/instrumentStorage");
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
export { addCacheStorageInstrumentation, addStorageInstrumentation };

//# sourceMappingURL=storageConfig.js.map