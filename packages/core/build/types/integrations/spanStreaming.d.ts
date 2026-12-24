export declare const INTEGRATION_NAME: 'SpanStreaming';
interface SpanStreamingOptions {
    /**
     * When enabled, a trace is flushed shortly after its segment span ends, rather than relying solely
     * on the buffer's timeout/size thresholds or an explicit `flushTraceSpans` emission.
     *
     *
     * @default true
     */
    flushOnSegmentEnd?: boolean;
}
/**
 * Implements the `traceLifecycle: 'stream'` way of sending spans. The SDK adds it for you when that option is set, so
 * you only need to add it yourself to change its options.
 */
export declare const spanStreamingIntegration: (options?: SpanStreamingOptions | undefined) => import("..").Integration & {
    name: "SpanStreaming";
};
export {};
//# sourceMappingURL=spanStreaming.d.ts.map