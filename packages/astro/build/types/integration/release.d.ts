import type { VitePlugin } from './cloudflare';
import type { BugTrackOptions } from './types';
/**
 * The release the integration gives the SDKs instead of the bundler plugin, unless `release.inject` is `false`.
 */
export declare function getRuntimeRelease(release: BugTrackOptions['release']): string | undefined;
/**
 * Sets the global the SDKs read the release from when `BugTrack.init` gets none. The integration puts it into the
 * page HTML for the browser, so the release stays out of the content-hashed client chunks.
 */
export declare function buildReleaseSnippet(release: string): string;
/**
 * Sets the release global at the start of every server entry, before anything that could call `BugTrack.init`.
 * It replaces the bundler plugin's release injection, which can't be turned off for the client build alone.
 */
export declare function makeServerReleaseVitePlugin(release: string): VitePlugin;
//# sourceMappingURL=release.d.ts.map