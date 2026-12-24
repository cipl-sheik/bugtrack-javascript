/**
 * Integration that filters out noisy http transactions such as requests to node_modules, favicon.ico, @id/, __manifest.
 * Adds entries to `ignoreSpans` so the filter applies in both static and streaming trace lifecycles.
 */
export declare const lowQualityTransactionsFilterIntegration: () => import("@bugtrack/core").Integration & {
    name: "LowQualityTransactionsFilter";
};
//# sourceMappingURL=lowQualityTransactionsFilterIntegration.d.ts.map