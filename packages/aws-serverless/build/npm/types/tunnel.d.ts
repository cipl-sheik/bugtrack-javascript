/**
 * The result shape API Gateway, function URLs and ALB accept from a handler.
 */
interface HttpResult {
    statusCode: number;
    headers?: Record<string, string>;
    multiValueHeaders?: Record<string, string[]>;
    body: string;
    isBase64Encoded: boolean;
}
/**
 * Answers a managed tunnel request that came in as an HTTP event, before the handler runs. Lambda runs no HTTP server,
 * so `wrapHandler` answers it from the handler invocation. Returns `undefined` for every other event.
 *
 * It never throws. Until a request is claimed, a failure hands the event to the handler. Once claimed, it ends in a
 * 500 instead, or a 502 when BugTrack's answer breaks off.
 */
export declare function handleTunnelEvent(event: unknown): Promise<HttpResult> | undefined;
/**
 * Answers a managed tunnel request for a streaming handler, writing the answer to its response stream. Returns
 * `undefined` for every other event, or when the runtime has no `awslambda.HttpResponseStream`.
 */
export declare function handleStreamingTunnelEvent(event: unknown, responseStream: unknown): Promise<void> | undefined;
export {};
//# sourceMappingURL=tunnel.d.ts.map