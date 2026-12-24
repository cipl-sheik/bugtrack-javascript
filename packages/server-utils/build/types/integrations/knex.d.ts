/**
 * Adds tracing for queries run with Knex (`knex` >=0.10.0 <4). Requires the BugTrack runtime hook (`--import`) or a
 * BugTrack bundler plugin.
 */
export declare const knexIntegration: () => import("@bugtrack/core").Integration & {
    name: "Knex";
};
//# sourceMappingURL=knex.d.ts.map