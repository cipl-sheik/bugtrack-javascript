/**
 * Adds tracing for acquiring resources from a `generic-pool` pool (>=2.4.0 <4). Requires the BugTrack runtime hook
 * (`--import`) or a BugTrack bundler plugin.
 */
export declare const genericPoolIntegration: () => import("@bugtrack/core").Integration & {
    name: "GenericPool";
};
//# sourceMappingURL=generic-pool.d.ts.map