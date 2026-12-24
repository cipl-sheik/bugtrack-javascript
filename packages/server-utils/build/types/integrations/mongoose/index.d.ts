/**
 * Adds tracing for Mongoose (>=5.9.7) model and query operations. Versions before 9.7 require the BugTrack runtime
 * hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const mongooseIntegration: () => import("@bugtrack/core").Integration & {
    name: "Mongoose";
};
//# sourceMappingURL=index.d.ts.map