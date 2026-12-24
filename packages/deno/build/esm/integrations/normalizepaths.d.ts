/**
 * Makes stack frame paths relative to your app's root directory, so they match your uploaded source maps.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.normalizePathsIntegration(),
 *   ],
 * })
 * ```
 */
export declare const normalizePathsIntegration: () => import("@bugtrack/core").Integration & {
    name: "NormalizePaths";
};
