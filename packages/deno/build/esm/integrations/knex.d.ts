/**
 * Traces queries made with `knex`.
 *
 * @deprecated Use `knexIntegration` instead. This alias will be removed
 * in a future major.
 */
export declare const denoKnexIntegration: () => import("@bugtrack/core").Integration & {
    name: "Knex";
};
