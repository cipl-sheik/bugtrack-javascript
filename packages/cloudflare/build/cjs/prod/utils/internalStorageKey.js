let _bugtrack_core = require("@bugtrack/core");
// src/utils/internalStorageKey.ts
/**
* Cloudflare frameworks that build on Durable Objects (`agents`, `partyserver`, ...) also manage
* their own internal KV entries alongside their internal SQLite tables, namespaced with a reserved
* prefix — e.g. `cf_agents_state`, `cf_agents_mcp_servers`, `__ps_name`. Reads/writes of these
* (message persistence, MCP connection bookkeeping, name hydration) are framework implementation
* details that otherwise flood traces with dozens of zero-signal `durable_object_storage_*` spans
* per request, so we match the reserved prefixes rather than an enumerated list. This mirrors the
* `cf_` convention used for internal SQL tables (see `targetsCloudflareInternalTable`).
*
* The prefixes are a reserved convention for framework-managed entries, so user keys should not use
* them. In case a user key does collide, the `durableObjectStorageSpanAllowlist` option lets them
* opt those keys back into instrumentation.
*/
function targetsCloudflareInternalKey(key, allowlist) {
	if (!key) return false;
	if (!(key.startsWith("cf_") || key.startsWith("cf:") || key.startsWith("__ps_") || key.startsWith("/"))) return false;
	return !allowlist?.length || !(0, _bugtrack_core.stringMatchesSomePattern)(key, allowlist, true);
}
/**
* Extracts the KV keys a Durable Object storage call targets, so the caller can decide whether the
* operation only touches framework-internal entries. Returns `undefined` when the keys can't be
* determined from the arguments (e.g. `list()` without a prefix), in which case the call is treated
* as user work and stays instrumented.
*/
function getStorageKeys(methodName, args) {
	const [first] = args;
	if (methodName === "get" || methodName === "delete") {
		if (typeof first === "string") return [first];
		if (Array.isArray(first)) return first.filter((k) => typeof k === "string");
		return;
	}
	if (methodName === "put") {
		if (typeof first === "string") return [first];
		if (first && typeof first === "object" && !Array.isArray(first)) return Object.keys(first);
		return;
	}
	if (methodName === "list") {
		const prefix = first && typeof first === "object" ? first.prefix : void 0;
		return typeof prefix === "string" ? [prefix] : void 0;
	}
}
exports.getStorageKeys = getStorageKeys;
exports.targetsCloudflareInternalKey = targetsCloudflareInternalKey;

//# sourceMappingURL=internalStorageKey.js.map