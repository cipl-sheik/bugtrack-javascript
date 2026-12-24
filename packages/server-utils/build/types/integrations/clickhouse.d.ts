/**
 * Adds tracing for queries made with ClickHouse (`@clickhouse/client` and `@clickhouse/client-web` >=1.1.0 <2).
 * Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const clickhouseIntegration: () => import("@bugtrack/core").Integration & {
    name: "ClickHouse";
};
//# sourceMappingURL=clickhouse.d.ts.map