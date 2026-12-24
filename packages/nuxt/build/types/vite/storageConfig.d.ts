import type { Nuxt } from '@nuxt/schema';
import type { Nitro } from 'nitropack/types';
/**
 * Prepares the storage config export to be used in the runtime storage instrumentation.
 */
export declare function addStorageInstrumentation(nuxt: Nuxt, isLegacyNitro: boolean): void;
/**
 * Instruments the storage behind Nitro v3's cached functions and handlers.
 *
 * Nitro v3 creates that storage in the `#nitro/virtual/cache` module, which is generated at build time and
 * can't be reached at runtime, so the module's `createCacheStorage` export is wrapped while bundling.
 */
export declare function addCacheStorageInstrumentation(nitro: Nitro): void;
//# sourceMappingURL=storageConfig.d.ts.map