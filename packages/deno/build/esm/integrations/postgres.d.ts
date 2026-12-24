/**
 * Traces queries made with `pg` (node-postgres).
 *
 * @deprecated Use `postgresIntegration` instead. This alias will be
 * removed in a future major.
 */
export declare const denoPostgresIntegration: (options?: {
    ignoreConnectSpans?: boolean;
} | undefined) => import("@bugtrack/core").Integration & {
    name: "Postgres";
};
