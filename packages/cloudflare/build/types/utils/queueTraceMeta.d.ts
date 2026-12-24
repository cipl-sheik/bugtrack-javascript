export declare function addQueueTraceContext(body: unknown, bugtrackTrace: string | undefined): unknown;
export declare function extractQueueTraceContext(body: unknown): {
    traceId: string;
    spanId: string;
    sampled: boolean | undefined;
} | undefined;
//# sourceMappingURL=queueTraceMeta.d.ts.map