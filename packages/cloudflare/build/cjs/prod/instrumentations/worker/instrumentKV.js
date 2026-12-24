let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
// src/instrumentations/worker/instrumentKV.ts
const ORIGIN = "auto.cache.cloudflare.kv";
const OPERATION_SPAN_OPS = {
	get: _bugtrack_conventions_op.CACHE_GET,
	getWithMetadata: _bugtrack_conventions_op.CACHE_GET,
	put: _bugtrack_conventions_op.CACHE_PUT,
	delete: _bugtrack_conventions_op.CACHE_REMOVE,
	list: _bugtrack_conventions_op.CACHE_GET
};
function getCacheKeys(operation, args) {
	if (operation === "list") return;
	const key = args[0];
	if (Array.isArray(key)) return key.map((value) => String(value));
	return typeof key === "string" ? [key] : key == null ? void 0 : [String(key)];
}
function createSpanOptions(bindingName, operation, args) {
	const cacheOperation = OPERATION_SPAN_OPS[operation];
	const cacheOperationName = _bugtrack_core.CACHE_OPERATION_NAMES[cacheOperation];
	const keys = getCacheKeys(operation, args);
	return {
		name: cacheOperation,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: cacheOperation,
			[_bugtrack_conventions_attributes.CACHE_OPERATION]: cacheOperationName,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: ORIGIN,
			...keys && keys.length > 0 && { [_bugtrack_conventions_attributes.CACHE_KEY]: keys },
			[_bugtrack_conventions_attributes.DB_OPERATION_NAME]: operation,
			[_bugtrack_conventions_attributes.DB_COLLECTION_NAME]: bindingName,
			[_bugtrack_conventions_attributes.DB_SYSTEM_NAME]: "cloudflare-kv"
		}
	};
}
function resolveCacheHit(operation, result) {
	if (operation === "list") return false;
	if (result instanceof Map) return Array.from(result.values()).some((value) => resolveCacheHit(operation, value));
	if (operation === "getWithMetadata" && (0, _bugtrack_core.isObjectLike)(result) && "value" in result) return result.value != null;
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
				return (0, _bugtrack_core.startSpan)(createSpanOptions(bindingName, operation, args), async (span) => {
					const result = await Reflect.apply(original, target, args);
					if (operation === "get" || operation === "getWithMetadata") span.setAttribute(_bugtrack_conventions_attributes.CACHE_HIT, resolveCacheHit(operation, result));
					return result;
				});
			};
		}
		return Reflect.get(target, prop, receiver);
	} });
}
exports.instrumentKV = instrumentKV;

//# sourceMappingURL=instrumentKV.js.map