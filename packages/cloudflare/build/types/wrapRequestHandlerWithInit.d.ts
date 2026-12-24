import type { CfProperties, IncomingRequestCfProperties } from '@cloudflare/workers-types';
import type { CloudflareClient, CloudflareOptions } from './client';
import type { ExecutionContextCompat } from './executionContext';
export interface RequestHandlerWrapperOptions {
    options: CloudflareOptions;
    request: Request<unknown, IncomingRequestCfProperties<unknown> | CfProperties<unknown>>;
    context: ExecutionContextCompat | undefined;
    /**
     * If true, errors will be captured, rethrown and sent to BugTrack.
     * Otherwise, errors are rethrown but not captured.
     *
     * You most likely don't want to set this to `false`, if you use `wrapRequestHandler` directly.
     * This is primarily meant as an escape hatch for higher-level SDKs relying on additional error
     * capturing mechanisms where this wrapper captures errors too early or too generally.
     *
     * @default true
     */
    captureErrors?: boolean;
}
type InitSdk = (options: CloudflareOptions) => CloudflareClient | undefined;
/**
 * Same as {@link wrapRequestHandler}, but with the SDK initialization injected.
 *
 * Wrappers that are only reachable from the main entry point — where `nodejs_compat` is a
 * requirement anyway — pass `init` from `sdk.ts` so `enableOpenTelemetrySetup` is honored.
 *
 * @internal
 */
export declare function wrapRequestHandlerWithInit(wrapperOptions: RequestHandlerWrapperOptions, handler: (...args: unknown[]) => Response | Promise<Response>, initSdk: InitSdk): Promise<Response>;
export {};
//# sourceMappingURL=wrapRequestHandlerWithInit.d.ts.map