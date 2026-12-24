/**
 * Instruments Deno.cron to automatically capture cron check-ins.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.denoCronIntegration(),
 *   ],
 * })
 * ```
 */
export declare const denoCronIntegration: () => import("@bugtrack/core").Integration & {
    name: "DenoCron";
};
