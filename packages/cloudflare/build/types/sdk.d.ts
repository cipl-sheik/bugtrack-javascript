import type { CloudflareClient, CloudflareOptions } from './client';
import { type RequestHandlerWrapperOptions } from './wrapRequestHandlerWithInit';
export { _clearGlobalClientCache } from './clientCache';
export { getDefaultIntegrations } from './baseSdk';
/**
 * Initializes the cloudflare SDK.
 */
export declare function init(userOptions: CloudflareOptions): CloudflareClient | undefined;
/**
 * `wrapRequestHandler` backed by `init`, so the request honors `enableOpenTelemetrySetup`. The
 * `@bugtrack/cloudflare/request` variant deliberately skips it to stay usable without `nodejs_compat`.
 *
 * For framework SDKs building on the main entry point, e.g. SvelteKit, whose OpenTelemetry spans
 * need the tracer provider.
 *
 * @internal
 */
export declare function _INTERNAL_wrapRequestHandler(wrapperOptions: RequestHandlerWrapperOptions, handler: (...args: unknown[]) => Response | Promise<Response>): Promise<Response>;
//# sourceMappingURL=sdk.d.ts.map