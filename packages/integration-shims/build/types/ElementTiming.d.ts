/**
 * This is a shim for the ElementTiming integration.
 * It is needed in order for the CDN bundles to continue working when users add/remove metrics
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
export declare const elementTimingIntegrationShim: () => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=ElementTiming.d.ts.map