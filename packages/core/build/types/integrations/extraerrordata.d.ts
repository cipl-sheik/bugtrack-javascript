interface ExtraErrorDataOptions {
    /**
     * The object depth up to which to capture data on error objects.
     */
    depth: number;
    /**
     * Whether to capture error causes. Defaults to true.
     *
     * More information: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause
     */
    captureErrorCause: boolean;
}
/**
 * Adds the custom properties of error objects (anything besides `name`, `message` and `stack`) to the event.
 */
export declare const extraErrorDataIntegration: (options?: Partial<ExtraErrorDataOptions> | undefined) => import("..").Integration & {
    name: "ExtraErrorData";
};
export {};
//# sourceMappingURL=extraerrordata.d.ts.map