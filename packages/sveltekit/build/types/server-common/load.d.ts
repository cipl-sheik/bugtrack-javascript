/**
 * @inheritdoc
 */
export declare function wrapLoadWithBugTrack<T extends (...args: any) => any>(origLoad: T): T;
/**
 * Wrap a server-only load function (e.g. +page.server.js or +layout.server.js) with BugTrack functionality
 *
 * Usage:
 *
 * ```js
 * // +page.serverjs
 *
 * import { wrapServerLoadWithBugTrack }
 *
 * export const load = wrapServerLoadWithBugTrack((event) => {
 *   // your load code
 * });
 * ```
 *
 * @param origServerLoad SvelteKit user defined server-only load function
 */
export declare function wrapServerLoadWithBugTrack<T extends (...args: any) => any>(origServerLoad: T): T;
//# sourceMappingURL=load.d.ts.map