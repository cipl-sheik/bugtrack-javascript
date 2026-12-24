/**
 * Keeps the right BugTrack context in callbacks of memoized functions (`lru-memoizer` >=2.1.0 <4), so errors and spans
 * are linked to the request that caused them. Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const lruMemoizerIntegration: () => import("@bugtrack/core").Integration & {
    name: "LruMemoizer";
};
//# sourceMappingURL=lru-memoizer.d.ts.map