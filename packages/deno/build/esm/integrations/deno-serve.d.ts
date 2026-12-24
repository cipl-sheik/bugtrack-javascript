import type { Integration, MaxRequestBodySize, Span } from '@bugtrack/core';
export type DenoServeIntegrationOptions = {
    /**
     * Controls the maximum size of incoming HTTP request bodies attached to events.
     * An explicit value overrides `dataCollection.httpBodies`.
     *
     * If `dataCollection.httpBodies` excludes `'incomingRequest'`, body capture defaults to `'none'`.
     *
     * @default 'medium'
     */
    maxRequestBodySize?: MaxRequestBodySize;
    /**
     * Do not capture the request body for incoming requests where the given callback returns `true`.
     *
     * `url` is the full URL of the request, including the query string. `request` is the incoming
     * {@link Request}. The callback runs before the SDK reads the body.
     */
    ignoreRequestBody?: (url: string, request: Request) => boolean;
    /**
     * Do not capture server spans for incoming requests whose URL path makes the given callback return `true`.
     *
     * `urlPath` is the path of the request, including the query string. `request` is the incoming
     * {@link Request}. Errors thrown by the handler are still captured.
     */
    ignoreIncomingRequests?: (urlPath: string, request: Request) => boolean;
    /**
     * Whether to automatically ignore common static asset requests (favicon.ico, robots.txt, etc.)
     * when creating server spans.
     *
     * @default `true`
     */
    ignoreStaticAssets?: boolean;
    /**
     * Whether to create spans for incoming requests.
     * Errors are still captured and request data is still attached when this is `false`.
     * Defaults to the client's tracing configuration (`hasSpansEnabled`).
     */
    spans?: boolean;
    /**
     * A hook that can be used to mutate the span for incoming requests.
     * This is triggered after the span is created, before the request handler runs.
     */
    onSpanCreated?: (span: Span, request: Request) => void;
    /**
     * A hook that can be used to mutate the span one last time before it ends.
     * For a streamed response, this runs when the stream finishes.
     * It is not called when the request handler throws.
     */
    onSpanEnd?: (span: Span, request: Request, response: Response) => void;
    /**
     * Whether the integration should create [Sessions](https://docs.bugtrack.io/product/releases/health/#sessions) for
     * incoming requests to track the health and crash-free rate of your releases in BugTrack.
     *
     * For a streamed response, the session ends when the stream finishes.
     *
     * @default `true`
     */
    sessions?: boolean;
    /**
     * Number of milliseconds until sessions are flushed as a session aggregate.
     *
     * @default `60000` (60s)
     */
    sessionFlushingDelayMS?: number;
    /**
     * Do not capture spans for incoming `Deno.serve` requests with the given status codes.
     * By default, some 3xx and 4xx status codes are dropped (see @default).
     * Expects an array of status codes or a range of status codes, e.g. [[300,399], 404] would ignore 3xx and 404 status codes.
     *
     * Applies only to spans this integration creates. `node:http` requests are covered by
     * `denoHttpIntegration`'s own option of the same name. Pass `[]` to keep everything.
     *
     * Only takes effect with `traceLifecycle: 'static'`. The default `'stream'` lifecycle does not
     * produce transaction events, so the filter does not run.
     *
     * @default `[[401, 404], [301, 303], [305, 399]]`
     *
     * @deprecated This option only has an effect if `traceLifecycle` is set to `'static'`. With span streaming
     * (`traceLifecycle: 'stream'`, the default), the SDK ignores it: child spans are sent as they end, before the
     * response status code is known, so a request's spans cannot be dropped retroactively. `ignoreStatusCodes` will be
     * removed in v12 of the SDK.
     */
    ignoreStatusCodes?: (number | [number, number])[];
};
export type ServeParams = [Deno.ServeHandler<Deno.NetAddr>] | [Deno.ServeUnixOptions, Deno.ServeHandler<Deno.UnixAddr>] | [Deno.ServeVsockOptions, Deno.ServeHandler<Deno.VsockAddr>] | [Deno.ServeTcpOptions | (Deno.ServeTcpOptions & Deno.TlsCertifiedKeyPem), Deno.ServeHandler<Deno.NetAddr>] | [Deno.ServeUnixOptions & Deno.ServeInit<Deno.UnixAddr>] | [Deno.ServeVsockOptions & Deno.ServeInit<Deno.VsockAddr>] | [(Deno.ServeTcpOptions | (Deno.ServeTcpOptions & Deno.TlsCertifiedKeyPem)) & Deno.ServeInit<Deno.NetAddr>];
/**
 * Traces incoming requests handled by `Deno.serve` and captures errors thrown in the handler.
 */
export declare const denoServeIntegration: (options?: DenoServeIntegrationOptions | undefined) => Integration & {
    name: string;
};
