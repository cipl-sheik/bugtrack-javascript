/**
 * This is a shim for the SpanStreaming integration.
 * It is needed in order for the CDN bundles to continue working when users add/remove span streaming
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
export declare const spanStreamingIntegrationShim: () => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=SpanStreaming.d.ts.map