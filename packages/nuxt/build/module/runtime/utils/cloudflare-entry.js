import { GLOBAL_OBJ } from "@bugtrack/core";
// src/runtime/utils/cloudflare-entry.ts
const CLOUDFLARE_ENTRY_WRAPPED_FLAG = "__BUGTRACK_NUXT_CLOUDFLARE_ENTRY_WRAPPED__";
/** Records that the BugTrack Nuxt module wrapped the Worker entry with `withBugTrack`. */
function markCloudflareEntryWrapped() {
	GLOBAL_OBJ[CLOUDFLARE_ENTRY_WRAPPED_FLAG] = true;
}
/** Whether the BugTrack Nuxt module wrapped the Worker entry with `withBugTrack`. */
function isCloudflareEntryWrapped() {
	return GLOBAL_OBJ[CLOUDFLARE_ENTRY_WRAPPED_FLAG] === true;
}
export { isCloudflareEntryWrapped, markCloudflareEntryWrapped };
