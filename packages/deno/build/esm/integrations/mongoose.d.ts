/**
 * Traces queries made with `mongoose`.
 *
 * @deprecated Use `mongooseIntegration` instead. This alias will be
 * removed in a future major.
 */
export declare const denoMongooseIntegration: () => import("@bugtrack/core").Integration & {
    name: "Mongoose";
};
