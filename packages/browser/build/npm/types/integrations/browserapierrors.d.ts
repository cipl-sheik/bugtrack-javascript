interface BrowserApiErrorsOptions {
    setTimeout: boolean;
    setInterval: boolean;
    requestAnimationFrame: boolean;
    XMLHttpRequest: boolean;
    eventTarget: boolean | string[];
    /**
     * If you experience issues with this integration causing double-invocations of event listeners,
     * try setting this option to `true`. It will unregister the original callbacks from the event targets
     * before adding the instrumented callback.
     *
     * @default false
     */
    unregisterOriginalCallbacks: boolean;
}
/**
 * Captures errors thrown in timers, `requestAnimationFrame` callbacks, event listeners and XHR callbacks, with
 * context about where they were thrown.
 *
 * It hooks into these browser APIs globally, so it captures errors from any code on the page, including third-party
 * scripts.
 */
export declare const browserApiErrorsIntegration: (options?: Partial<BrowserApiErrorsOptions> | undefined) => import("@bugtrack/core").Integration & {
    name: "BrowserApiErrors";
};
export {};
//# sourceMappingURL=browserapierrors.d.ts.map