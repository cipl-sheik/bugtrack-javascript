import type { CloudflareOptions } from './client';
import { type RequestHandlerWrapperOptions } from './wrapRequestHandlerWithInit';
/**
 * Wraps a cloudflare request handler in BugTrack instrumentation.
 *
 * The client uses the same default integrations as `init`, without setting up an OpenTelemetry
 * tracer provider. This entry point also works on runtimes that cannot enable the `nodejs_compat`
 * compatibility flag, such as Shopify Oxygen.
 */
export declare function wrapRequestHandler(wrapperOptions: Omit<RequestHandlerWrapperOptions, 'options'> & {
    options: Omit<CloudflareOptions, 'enableOpenTelemetrySetup'>;
}, handler: (...args: unknown[]) => Response | Promise<Response>): Promise<Response>;
export { httpServerIntegration } from './integrations/httpServer';
//# sourceMappingURL=request.d.ts.map