import type { ServerEntry } from './wrapFetchWithBugTrack';
/**
 * Writes the release at the end of the `<head>` of each page the server entry renders, where the client SDK reads it.
 * The `bugtrackTanstackStart` Vite plugin wraps the server entry with this when it builds the app.
 *
 * @internal Only the code the Vite plugin generates calls this, so its parameters can change at any time.
 */
export declare function addReleaseMetaTag<T extends ServerEntry>(serverEntry: T, release: string): T;
//# sourceMappingURL=releaseMetaTag.d.ts.map