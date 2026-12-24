import type { NextConfigObject, BugTrackBuildOptions } from '../types';
/**
 * Whether the release goes into the client bundles. A static export has no server to send it in a header, so it
 * always does.
 */
export declare function shouldInjectReleaseIntoClient(userNextConfig: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions): boolean;
/**
 * Adds the release in a `Server-Timing` header to every response outside of `/_next/`, for the browser SDK to read
 * from the document response when the release is not in the client bundles.
 *
 * Note: this mutates `userNextConfig`.
 */
export declare function maybeAddReleaseServerTimingHeader(userNextConfig: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions, releaseName: string | undefined): void;
//# sourceMappingURL=release.d.ts.map