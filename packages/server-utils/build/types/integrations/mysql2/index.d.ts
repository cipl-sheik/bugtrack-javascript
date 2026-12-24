/**
 * Adds tracing for queries made with MySQL2 (`mysql2` >=1.4.2). Versions before 3.20 require the BugTrack runtime hook
 * (`--import`) or a BugTrack bundler plugin, and on those versions queries run with the streaming form
 * (`connection.query(sql).on('result', …)`) aren't traced.
 */
export declare const mysql2Integration: () => import("@bugtrack/core").Integration & {
    name: "Mysql2";
};
//# sourceMappingURL=index.d.ts.map