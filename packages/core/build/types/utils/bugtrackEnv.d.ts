/**
 * Builds a BugTrack DSN from the project ingest URL and API key.
 *
 * Example:
 *   BUGTRACK_URL=https://appradar.example/api/v1/ingest
 *   BUGTRACK_KEY=btk_prefix_secret
 * becomes:
 *   https://btk_prefix_secret@appradar.example/1
 */
export declare function dsnFromBugTrackUrlAndKey(url: string | undefined, key: string | undefined): string | undefined;
/** Reads BUGTRACK_DSN, or BUGTRACK_URL + BUGTRACK_KEY, from the environment. */
export declare function dsnFromBugTrackEnv(env?: Record<string, string | undefined> | undefined): string | undefined;
export declare function bugTrackAuthHeaders(apiKey: string | undefined): Record<string, string>;
//# sourceMappingURL=bugtrackEnv.d.ts.map