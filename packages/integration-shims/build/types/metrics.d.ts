/**
 * This is a shim for the metrics namespace.
 * It is needed in order for the CDN bundles to continue working when users add/remove metrics
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
declare function metricShim(_name: unknown, _value?: unknown, _options?: unknown): void;
export declare const metricsShim: {
    count: typeof metricShim;
    gauge: typeof metricShim;
    distribution: typeof metricShim;
};
export {};
//# sourceMappingURL=metrics.d.ts.map