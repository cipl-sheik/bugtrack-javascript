/**
 * Adds tracing for SQL Server queries made with Tedious (`tedious` >=1.11.0 <21). Requires the BugTrack runtime hook
 * (`--import`) or a BugTrack bundler plugin.
 */
export declare const tediousIntegration: () => import("@bugtrack/core").Integration & {
    name: "Tedious";
};
//# sourceMappingURL=tedious.d.ts.map