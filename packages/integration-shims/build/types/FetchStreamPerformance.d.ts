/**
 * This is a shim for the FetchStreamPerformance integration.
 * It is needed in order for the CDN bundles to continue working when users add/remove this integration
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
export declare const fetchStreamPerformanceIntegrationShim: () => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=FetchStreamPerformance.d.ts.map