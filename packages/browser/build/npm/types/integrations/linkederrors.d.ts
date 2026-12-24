interface LinkedErrorsOptions {
    key?: string;
    limit?: number;
}
/**
 * Captures the `cause` chain of an error, so the error and the errors that caused it show up together in one event.
 */
export declare const linkedErrorsIntegration: (options?: LinkedErrorsOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "LinkedErrors";
};
export {};
//# sourceMappingURL=linkederrors.d.ts.map