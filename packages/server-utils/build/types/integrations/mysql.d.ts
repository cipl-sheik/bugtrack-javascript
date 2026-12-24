/**
 * Adds tracing for queries made with MySQL (`mysql` >=2 <3). Requires the BugTrack runtime hook (`--import`) or a BugTrack
 * bundler plugin.
 */
export declare const mysqlIntegration: () => import("@bugtrack/core").Integration & {
    name: "Mysql";
};
//# sourceMappingURL=mysql.d.ts.map