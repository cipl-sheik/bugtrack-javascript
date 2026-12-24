type MaybeInstrumented<T> = T & {
    __bugtrack_instrumented__?: boolean;
};
/**
 * Creates the Nitro storage plugin setup by instrumenting all relevant storage drivers.
 *
 * The `useStorage` parameter is typed as `() => unknown` because nitropack (Nitro v2) and nitro (Nitro v3+) define `StorageValue` differently.
 * Cast to `NitroStorage` is safe since all Nitro versions expose `getMounts()` at runtime.
 */
export declare function createStoragePlugin(useStorage: () => unknown, userStorageMounts: string[]): void;
/**
 * The storage behind Nitro v3's `defineCachedFunction` and `defineCachedHandler` (an `ocache` storage).
 */
interface NitroCacheStorage {
    get(key: string): unknown;
    set(key: string, value: unknown, opts?: {
        ttl?: number;
    }): unknown;
}
/**
 * Instruments the storage that Nitro v3 caches functions and handlers in.
 *
 * Unlike Nitro v2, Nitro v3 only writes its cache to KV storage with the `kv` cache driver, so the KV
 * driver instrumentation doesn't see the default `memory` or the `fs` cache driver.
 * The storage is patched in place because `ocache` reads other properties, like `binary`, from it.
 */
export declare function instrumentCacheStorage<T extends NitroCacheStorage>(storage: MaybeInstrumented<T>, driverName: string): T;
export {};
//# sourceMappingURL=instrumentStorage.d.ts.map