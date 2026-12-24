import { BUGTRACK_OP, BUGTRACK_ORIGIN, CACHE_HIT, CACHE_KEY, CACHE_OPERATION, DB_COLLECTION_NAME, DB_OPERATION_NAME, DB_SYSTEM_NAME } from "@bugtrack/conventions/attributes";
import { CACHE_GET, CACHE_PUT, CACHE_REMOVE } from "@bugtrack/conventions/op";
import { CACHE_OPERATION_NAMES, isObjectLike, startSpan } from "@bugtrack/core";
// src/instrumentations/worker/instrumentKV.ts
const ORIGIN = "auto.cache.cloudflare.kv";
const OPERATION_SPAN_OPS = {
	get: CACHE_GET,
	getWithMetadata: CACHE_GET,
	put: CACHE_PUT,
	delete: CACHE_REMOVE,
	list: CACHE_GET
};
function getCacheKeys(operation, args) {
	if (operation === "list") return;
	const key = args[0];
	if (Array.isArray(key)) return key.map((value) => String(value));
	return typeof key === "string" ? [key] : key == null ? void 0 : [String(key)];
}
function createSpanOptions(bindingName, operation, args) {
	const cacheOperation = OPERATION_SPAN_OPS[operation];
	const cacheOperationName = CACHE_OPERATION_NAMES[cacheOperation];
	const keys = getCacheKeys(operation, args);
	return {
		name: cacheOperation,
		attributes: {
			[BUGTRACK_OP]: cacheOperation,
			[CACHE_OPERATION]: cacheOperationName,
			[BUGTRACK_ORIGIN]: ORIGIN,
			...keys && keys.length > 0 && { [CACHE_KEY]: keys },
			[DB_OPERATION_NAME]: operation,
			[DB_COLLECTION_NAME]: bindingName,
			[DB_SYSTEM_NAME]: "cloudflare-kv"
		}
	};
}
function resolveCacheHit(operation, result) {
	if (operation === "list") return false;
	if (result instanceof Map) return Array.from(result.values()).some((value) => resolveCacheHit(operation, value));
	if (operation === "getWithMetadata" && isObjectLike(result) && "value" in result) return result.value != null;
	return result != null;
}
/**
* Wraps a Cloudflare Workers KV binding to create cache spans on namespace operations.
*
* Instrumented methods: get, getWithMetadata, put, delete, and list.
*/
function instrumentKV(kv, bindingName) {
	return new Proxy(kv, { get(target, prop, receiver) {
		if (prop === "get" || prop === "getWithMetadata" || prop === "put" || prop === "delete" || prop === "list") {
			const original = Reflect.get(target, prop, receiver);
			if (typeof original !== "function") return original;
			return function(...args) {
				const operation = prop;
				return startSpan(createSpanOptions(bindingName, operation, args), async (span) => {
					const result = await Reflect.apply(original, target, args);
					if (operation === "get" || operation === "getWithMetadata") span.setAttribute(CACHE_HIT, resolveCacheHit(operation, result));
					return result;
				});
			};
		}
		return Reflect.get(target, prop, receiver);
	} });
}
export { instrumentKV };

//# sourceMappingURL=instrumentKV.js.map