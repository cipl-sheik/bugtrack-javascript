import { BUGTRACK_OP, BUGTRACK_ORIGIN, CACHE_HIT, CACHE_KEY, CACHE_OPERATION, DB_COLLECTION_NAME, DB_OPERATION_NAME, DB_SYSTEM_NAME } from "@bugtrack/conventions/attributes";
import { CACHE_GET, CACHE_PUT, CACHE_REMOVE } from "@bugtrack/conventions/op";
import { CACHE_OPERATION_NAMES, captureException, debug, getClient, handleCallbackErrors, hasSpanStreamingEnabled, isObjectLike, startSpan } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
// src/runtime/utils/instrumentStorage.ts
/**
* Methods that should have an attribute to indicate a cache hit.
*/
const CACHE_HIT_METHODS = /* @__PURE__ */ new Set([
	"hasItem",
	"getItem",
	"getItemRaw",
	"getItems"
]);
/**
* Maps each unstorage method to a convention cache op. Reads (including existence and key
* listing) are `cache.get`, writes are `cache.put`, and deletions are `cache.remove`.
* The precise method stays available on `db.operation.name`.
*/
const METHOD_SPAN_OPS = {
	hasItem: CACHE_GET,
	getItem: CACHE_GET,
	getItemRaw: CACHE_GET,
	getItems: CACHE_GET,
	getKeys: CACHE_GET,
	setItem: CACHE_PUT,
	setItemRaw: CACHE_PUT,
	setItems: CACHE_PUT,
	removeItem: CACHE_REMOVE,
	clear: CACHE_REMOVE
};
/**
* Creates the Nitro storage plugin setup by instrumenting all relevant storage drivers.
*
* The `useStorage` parameter is typed as `() => unknown` because nitropack (Nitro v2) and nitro (Nitro v3+) define `StorageValue` differently.
* Cast to `NitroStorage` is safe since all Nitro versions expose `getMounts()` at runtime.
*/
function createStoragePlugin(useStorage, userStorageMounts) {
	const storage = useStorage();
	const userMounts = new Set(userStorageMounts.map((m) => `${m}:`));
	debug.log("[storage] Starting to instrument storage drivers...");
	userMounts.add("cache:");
	userMounts.add("");
	const mounts = storage.getMounts();
	for (const mount of mounts) {
		if (!userMounts.has(mount.base)) continue;
		instrumentDriver(mount.driver, mount.base);
	}
	storage.mount = wrapStorageMount(storage);
}
/**
* Instruments a driver by wrapping all method calls using proxies.
*/
function instrumentDriver(driver, mountBase) {
	if (driver.__bugtrack_instrumented__) {
		debug.log(`[storage] Driver already instrumented: "${driver.name}". Skipping...`);
		return driver;
	}
	debug.log(`[storage] Instrumenting driver: "${driver.name}" on mount: "${mountBase}"`);
	for (const methodName of [
		"hasItem",
		"getItem",
		"getItemRaw",
		"getItems",
		"setItem",
		"setItemRaw",
		"setItems",
		"removeItem",
		"getKeys",
		"clear"
	]) {
		const original = driver[methodName];
		if (typeof original !== "function") continue;
		driver[methodName] = createMethodWrapper(original, methodName, driver, mountBase);
	}
	driver.__bugtrack_instrumented__ = true;
	return driver;
}
/**
* Creates an instrumented method for the given method.
*/
function createMethodWrapper(original, methodName, driver, mountBase) {
	return new Proxy(original, { async apply(target, thisArg, args) {
		const options = createSpanStartOptions(methodName, driver, mountBase, args);
		debug.log(`[storage] Running method: "${methodName}" on driver: "${driver.name ?? "unknown"}"`);
		return traceCacheOperation(options, () => target.apply(thisArg, args), CACHE_HIT_METHODS.has(methodName) ? (result) => resolveCacheHit(methodName, args[0], result) : void 0);
	} });
}
/**
* Runs a cache operation in a span, optionally recording whether the result was a cache hit.
*/
function traceCacheOperation(options, operation, getCacheHit) {
	return handleCallbackErrors(() => startSpan(options, async (span) => {
		const result = await operation();
		if (getCacheHit) span.setAttribute(CACHE_HIT, getCacheHit(result));
		return result;
	}), (error) => {
		captureException(error, { mechanism: {
			handled: false,
			type: "auto.cache.nuxt"
		} });
	}, () => {
		flushIfServerless();
	});
}
/**
* Instruments the storage that Nitro v3 caches functions and handlers in.
*
* Unlike Nitro v2, Nitro v3 only writes its cache to KV storage with the `kv` cache driver, so the KV
* driver instrumentation doesn't see the default `memory` or the `fs` cache driver.
* The storage is patched in place because `ocache` reads other properties, like `binary`, from it.
*/
function instrumentCacheStorage(storage, driverName) {
	if (storage.__bugtrack_instrumented__) return storage;
	const originalGet = storage.get.bind(storage);
	const originalSet = storage.set.bind(storage);
	storage.get = (key) => traceCacheOperation(createCacheStorageSpanStartOptions("get", CACHE_GET, key, driverName), () => originalGet(key), isCacheEntryHit);
	storage.set = (key, value, opts) => traceCacheOperation(createCacheStorageSpanStartOptions("set", value == null ? CACHE_REMOVE : CACHE_PUT, key, driverName), () => originalSet(key, value, opts));
	storage.__bugtrack_instrumented__ = true;
	return storage;
}
function createCacheStorageSpanStartOptions(methodName, cacheOperation, key, driverName) {
	const client = getClient();
	return {
		name: client && hasSpanStreamingEnabled(client) ? cacheOperation : key,
		attributes: {
			[BUGTRACK_OP]: cacheOperation,
			[CACHE_OPERATION]: CACHE_OPERATION_NAMES[cacheOperation],
			[BUGTRACK_ORIGIN]: "auto.cache.nuxt",
			[CACHE_KEY]: key,
			[DB_OPERATION_NAME]: methodName,
			[DB_SYSTEM_NAME]: driverName
		}
	};
}
/**
* `ocache` storage holds full cache entries, so a stored but expired or stale entry is a miss.
*/
function isCacheEntryHit(entry) {
	return isObjectLike(entry) && !entry.stale && isFreshCacheEntry(entry);
}
/**
* Wraps the storage mount method to instrument the driver on future mounts.
*/
function wrapStorageMount(storage) {
	const original = storage.mount;
	if (original.__bugtrack_instrumented__) return original;
	function mountWithInstrumentation(base, driver) {
		debug.log(`[storage] Instrumenting mount: "${base}"`);
		const instrumentedDriver = instrumentDriver(driver, base);
		return original(base, instrumentedDriver);
	}
	mountWithInstrumentation.__bugtrack_instrumented__ = true;
	return mountWithInstrumentation;
}
/**
* Creates the span start options for the storage method.
*/
function createSpanStartOptions(methodName, driver, mountBase, args) {
	const keys = getCacheKeys(args?.[0], mountBase);
	const cacheOperation = METHOD_SPAN_OPS[methodName];
	const cacheOperationName = CACHE_OPERATION_NAMES[cacheOperation];
	const attributes = {
		[BUGTRACK_OP]: cacheOperation,
		[CACHE_OPERATION]: cacheOperationName,
		[BUGTRACK_ORIGIN]: "auto.cache.nuxt",
		[CACHE_KEY]: keys.length > 1 ? keys : keys[0],
		[DB_OPERATION_NAME]: methodName,
		[DB_COLLECTION_NAME]: mountBase.replace(/:$/, ""),
		[DB_SYSTEM_NAME]: driver.name ?? "unknown"
	};
	const client = getClient();
	return {
		name: client && hasSpanStreamingEnabled(client) ? cacheOperation : keys.join(", "),
		attributes
	};
}
/**
* Gets a normalized array of cache keys.
*/
function getCacheKeys(key, prefix) {
	if (Array.isArray(key)) return key.map((k) => normalizeKey(k, prefix));
	return [normalizeKey(key, prefix)];
}
/**
* Normalizes the key to a string for `cache.key` attribute.
*/
function normalizeKey(key, prefix) {
	if (typeof key === "string") return `${prefix}${key}`;
	if (isObjectLike(key) && "key" in key) return `${prefix}${key.key}`;
	return `${prefix}${key == null ? "" : String(key)}`;
}
const CACHED_FN_HANDLERS_RE = /^nitro:(functions|handlers):/i;
/**
* Resolves the `cache.hit` value for a read method. `hasItem` returns a boolean directly,
* `getItems` returns a `{ key, value }[]` where a hit means at least one entry has a value,
* and single-key reads fall back to the value-based `isCacheHit` check.
*/
function resolveCacheHit(methodName, key, result) {
	if (methodName === "hasItem") return Boolean(result);
	if (methodName === "getItems") return Array.isArray(result) && result.some((item) => isObjectLike(item) && item.value != null);
	return isCacheHit(key, result);
}
/**
* Since Nitro's cache may not utilize the driver's TTL, it is possible that the value is present in the cache but won't be used by Nitro.
* The maxAge and expires values are serialized by Nitro in the cache entry. This means the value presence does not necessarily mean a cache hit.
* So in order to properly report cache hits for `defineCachedFunction` and `defineCachedEventHandler` we need to check the cached value ourselves.
* First we check if the key matches the `defineCachedFunction` or `defineCachedEventHandler` key patterns, and if so we check the cached value.
*/
function isCacheHit(key, value) {
	try {
		const isEmpty = value == null;
		if (isEmpty || typeof key !== "string" || !CACHED_FN_HANDLERS_RE.test(key)) return !isEmpty;
		return validateCacheEntry(key, JSON.parse(String(value)));
	} catch {
		return false;
	}
}
/**
* Validates the cache entry.
*/
function validateCacheEntry(key, entry) {
	if (!isFreshCacheEntry(entry)) return false;
	/**
	* Pulled from Nitro's cache entry validation
	* https://github.com/nitrojs/nitro/blob/5508f71b77730e967fb131de817725f5aa7c4862/src/runtime/internal/cache.ts#L223-L241
	*/
	if (isResponseCacheEntry(key, entry)) {
		if ((entry.value.status ?? 0) >= 400) return false;
		if (entry.value.body === void 0) return false;
		if (entry.value.headers?.etag === "undefined" || entry.value.headers?.["last-modified"] === "undefined") return false;
	}
	return true;
}
function isFreshCacheEntry(entry) {
	return entry.value != null && Date.now() <= (entry.expires || 0);
}
/**
* Checks if the cache entry is a response cache entry.
*/
function isResponseCacheEntry(key, _) {
	return key.startsWith("nitro:handlers:");
}
export { createStoragePlugin, instrumentCacheStorage };
