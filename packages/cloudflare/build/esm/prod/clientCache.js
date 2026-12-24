import { GLOBAL_OBJ } from "@bugtrack/core";
// src/clientCache.ts
const GLOBAL_CLIENT_KEY = "__BUGTRACK_CLOUDFLARE_CLIENT__";
/** Returns the one cached Cloudflare client for this isolate. */
function getCachedClient() {
	return GLOBAL_OBJ[GLOBAL_CLIENT_KEY];
}
/** Stores the one Cloudflare client reused by every invocation in this isolate. */
function cacheClient(client) {
	GLOBAL_OBJ[GLOBAL_CLIENT_KEY] = client;
}
export { cacheClient, getCachedClient };

//# sourceMappingURL=clientCache.js.map