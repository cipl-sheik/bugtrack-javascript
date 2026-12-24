let _bugtrack_core = require("@bugtrack/core");
// src/clientCache.ts
const GLOBAL_CLIENT_KEY = "__BUGTRACK_CLOUDFLARE_CLIENT__";
/** Returns the one cached Cloudflare client for this isolate. */
function getCachedClient() {
	return _bugtrack_core.GLOBAL_OBJ[GLOBAL_CLIENT_KEY];
}
/** Stores the one Cloudflare client reused by every invocation in this isolate. */
function cacheClient(client) {
	_bugtrack_core.GLOBAL_OBJ[GLOBAL_CLIENT_KEY] = client;
}
exports.cacheClient = cacheClient;
exports.getCachedClient = getCachedClient;

//# sourceMappingURL=clientCache.js.map