interface InteractionsOptions {
    /**
     * The time that has to pass without any span being created.
     * If this time is exceeded, the interaction span will finish.
     *
     * Default: 1000 (ms)
     */
    idleTimeout?: number;
    /**
     * The max. time an interaction span may run.
     * If this time is exceeded, the interaction span will finish no matter what.
     *
     * Default: 30000 (ms)
     */
    finalTimeout?: number;
    /**
     * The max. time a child span of an interaction span may run.
     * If this time is exceeded, the interaction span will finish no matter what.
     *
     * Default: 15000 (ms)
     */
    childSpanTimeout?: number;
}
/**
 * Traces clicks on the page.
 *
 * Clicks during a pageload or navigation are added to that pageload or navigation. Clicks that happen afterwards are
 * recorded on their own, named after the current route, and include the requests and other work they trigger.
 *
 * Important: This integration is experimental and can produce noisy data. It requires `browserTracingIntegration`
 * (or another source of pageload and navigation spans) to know which route a click belongs to.
 *
 * @example
 * ```ts
 * BugTrack.init({
 *   integrations: [BugTrack.browserTracingIntegration(), BugTrack.interactionsIntegration()],
 * });
 * ```
 */
export declare const interactionsIntegration: (options?: InteractionsOptions | undefined) => import("@bugtrack/core").Integration & {
    name: string;
};
export {};
//# sourceMappingURL=interactions.d.ts.map