/**
 * Adds the user's locale, timezone and calendar to events.
 *
 * @example
 * ```js
 * import * as BugTrack from '@bugtrack/browser';
 *
 * BugTrack.init({
 *   integrations: [BugTrack.cultureContextIntegration()],
 * });
 * ```
 */
export declare const cultureContextIntegration: () => import("@bugtrack/core").Integration & {
    name: "CultureContext";
};
//# sourceMappingURL=culturecontext.d.ts.map