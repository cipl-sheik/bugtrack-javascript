/**
 * Adds tracing for operations run with the `mongodb` driver (>=3.3.0 <9). Query values are scrubbed. Requires the
 * BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const mongoIntegration: () => import("@bugtrack/core").Integration & {
    name: "Mongo";
};
//# sourceMappingURL=index.d.ts.map