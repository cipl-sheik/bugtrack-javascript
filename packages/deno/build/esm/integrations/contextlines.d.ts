/**
 * Resets the file cache. Exists for testing purposes.
 * @hidden
 */
export declare function resetFileContentCache(): void;
interface ContextLinesOptions {
    /**
     * Sets the number of context lines for each frame when loading a file.
     * Defaults to `dataCollection.frameContextLines` (5).
     *
     * Set to 0 to disable loading and inclusion of source files.
     *
     * When set, this option takes precedence over `dataCollection.frameContextLines`.
     **/
    frameContextLines?: number;
}
/**
 * Adds source context to event stacktraces.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.contextLinesIntegration(),
 *   ],
 * })
 * ```
 */
export declare const contextLinesIntegration: (options?: ContextLinesOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "ContextLines";
};
export {};
