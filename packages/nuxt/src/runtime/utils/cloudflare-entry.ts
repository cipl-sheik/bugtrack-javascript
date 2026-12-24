import { GLOBAL_OBJ } from '@bugtrack/core';

const CLOUDFLARE_ENTRY_WRAPPED_FLAG = '__BUGTRACK_NUXT_CLOUDFLARE_ENTRY_WRAPPED__';

type GlobalWithCloudflareEntryFlag = typeof GLOBAL_OBJ & { [CLOUDFLARE_ENTRY_WRAPPED_FLAG]?: boolean };

/** Records that the BugTrack Nuxt module wrapped the Worker entry with `withBugTrack`. */
export function markCloudflareEntryWrapped(): void {
  (GLOBAL_OBJ as GlobalWithCloudflareEntryFlag)[CLOUDFLARE_ENTRY_WRAPPED_FLAG] = true;
}

/** Whether the BugTrack Nuxt module wrapped the Worker entry with `withBugTrack`. */
export function isCloudflareEntryWrapped(): boolean {
  return (GLOBAL_OBJ as GlobalWithCloudflareEntryFlag)[CLOUDFLARE_ENTRY_WRAPPED_FLAG] === true;
}
