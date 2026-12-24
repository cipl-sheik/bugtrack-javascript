import type { HandleErrorFunction } from 'react-router';
export type BugTrackHandleErrorOptions = {
    logErrors?: boolean;
};
/**
 * A complete BugTrack-instrumented handleError implementation that handles error reporting
 *
 * @returns A BugTrack-instrumented handleError function
 */
export declare function createBugTrackHandleError({ logErrors }: BugTrackHandleErrorOptions): HandleErrorFunction;
//# sourceMappingURL=createBugTrackHandleError.d.ts.map