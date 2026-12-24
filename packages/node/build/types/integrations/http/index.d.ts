import type { RequestOptions } from 'node:http';
import type { HttpServerIntegrationOptions } from './httpServerIntegration';
import type { HttpServerSpansIntegrationOptions } from './httpServerSpansIntegration';
import type { OutgoingHttpRequestInstrumentationOptions } from './BugTrackHttpInstrumentation';
interface HttpOptions extends HttpServerIntegrationOptions, HttpServerSpansIntegrationOptions {
    /**
     * Whether breadcrumbs should be recorded for outgoing requests.
     * Defaults to true
     */
    breadcrumbs?: boolean;
    /**
     * If set to false, do not emit any spans.
     * This will ensure that the default HttpInstrumentation from OpenTelemetry is not setup,
     * only the BugTrack-specific instrumentation for request isolation is applied.
     *
     * Defaults to `true` when tracing is enabled.
     */
    spans?: boolean;
    /**
     * Whether to inject trace propagation headers (bugtrack-trace, baggage, traceparent) into outgoing HTTP requests.
     *
     * When set to `false`, BugTrack will not inject any trace propagation headers, but will still create breadcrumbs
     * (if `breadcrumbs` is enabled). This is useful when you run your own OpenTelemetry `HttpInstrumentation` and
     * want to avoid duplicate trace headers being injected by both BugTrack and OpenTelemetry.
     *
     * @default `true`
     */
    tracePropagation?: boolean;
    /**
     * Do not capture spans or breadcrumbs for outgoing HTTP requests to URLs where the given callback returns `true`.
     * This controls both span & breadcrumb creation - spans will be non recording if tracing is disabled.
     *
     * The `url` param contains the entire URL, including query string (if any), protocol, host, etc. of the outgoing request.
     * For example: `'https://someService.com/users/details?id=123'`
     *
     * The `request` param contains the original {@type RequestOptions} object used to make the outgoing request.
     * You can use it to filter on additional properties like method, headers, etc.
     */
    ignoreOutgoingRequests?: (url: string, request: RequestOptions) => boolean;
    /**
     * If true, do not generate spans for incoming requests at all.
     * This is used by Remix to avoid generating spans for incoming requests, as it generates its own spans.
     */
    disableIncomingRequestSpans?: boolean;
    /**
     * Called after an outgoing request span is created.
     * Only invoked when spans are created for outgoing requests.
     */
    outgoingRequestHook?: OutgoingHttpRequestInstrumentationOptions['outgoingRequestHook'];
    /**
     * Called when the outgoing request receives a response.
     * Only invoked when spans are created for outgoing requests.
     */
    outgoingResponseHook?: OutgoingHttpRequestInstrumentationOptions['outgoingResponseHook'];
    /**
     * Called when both the outgoing request and response are available.
     * Only invoked when spans are created for outgoing requests.
     */
    outgoingRequestApplyCustomAttributes?: OutgoingHttpRequestInstrumentationOptions['outgoingRequestApplyCustomAttributes'];
}
/**
 * Traces incoming and outgoing HTTP requests made with `node:http` and `node:https`, records breadcrumbs for
 * outgoing requests, and keeps each incoming request in its own scope.
 *
 * This is central to using the SDK on the server: without it, request context isolation does not work as expected,
 * and data from concurrent requests can end up on the wrong events.
 */
export declare const httpIntegration: (options?: HttpOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Http";
};
export {};
//# sourceMappingURL=index.d.ts.map