/**
 * Traces queries made with `mysql`.
 *
 * @deprecated Use `mysqlIntegration` instead. This alias will be removed
 * in a future major.
 */
export declare const denoMysqlIntegration: () => import("@bugtrack/core").Integration & {
    name: "Mysql";
};
