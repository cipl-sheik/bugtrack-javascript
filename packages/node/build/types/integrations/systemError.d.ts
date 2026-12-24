type Options = {
    /**
     * If true, includes the `path` and `dest` properties in the error context.
     */
    includePaths?: boolean;
};
/**
 * Adds the details of Node.js system errors (such as `ECONNREFUSED`), like the error code and syscall, to events.
 */
export declare const systemErrorIntegration: (options?: Options | undefined) => import("@bugtrack/core").Integration & {
    name: "NodeSystemError";
};
export {};
//# sourceMappingURL=systemError.d.ts.map