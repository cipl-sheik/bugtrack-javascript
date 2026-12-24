/**
 * Adds Deno related context to events. This includes contexts about app, device, os, v8, and TypeScript.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.denoContextIntegration(),
 *   ],
 * })
 * ```
 */
export declare const denoContextIntegration: () => import("@bugtrack/core").Integration & {
    name: "DenoContext";
};
