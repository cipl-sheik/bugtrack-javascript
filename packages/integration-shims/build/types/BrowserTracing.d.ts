/**
 * This is a shim for the BrowserTracing integration.
 * It is needed in order for the CDN bundles to continue working when users add/remove tracing
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
export declare const browserTracingIntegrationShim: (_options?: unknown) => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=BrowserTracing.d.ts.map