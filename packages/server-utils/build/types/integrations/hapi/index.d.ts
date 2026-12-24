import type { HapiShouldHandleError } from './hapi-types';
interface HapiIntegrationOptions {
    /**
     * Callback deciding whether an error should be captured and sent to BugTrack.
     *
     * By default, 5xx errors (and errors without a resolvable status) are sent,
     * while 3xx and 4xx errors are not. The hapi request's `response` carries the
     * resolved HTTP status.
     *
     * @example
     *
     * ```javascript
     * BugTrack.init({
     *   integrations: [
     *     BugTrack.hapiIntegration({
     *       shouldHandleError(_error, request) {
     *         return (request.response?.output?.statusCode ?? request.response?.statusCode ?? 500) >= 500;
     *       },
     *     }),
     *   ],
     * });
     * ```
     */
    shouldHandleError: HapiShouldHandleError;
}
/**
 * Adds tracing for hapi (`@hapi/hapi` >=17 <22) routes and server extensions. Use `setupHapiErrorHandler` to capture
 * errors. Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const hapiIntegration: (args_0?: Partial<HapiIntegrationOptions> | undefined) => import("@bugtrack/core").Integration & {
    name: "Hapi";
};
/**
 * Add a Hapi plugin to capture errors to BugTrack.
 *
 * @deprecated The error handler is now registered automatically when the Hapi
 * server starts (via the orchestrion `@hapi/hapi` instrumentation), so calling
 * this is no longer necessary. It remains a safe, idempotent operation when the
 * handler is already attached, and is kept for setups where auto-registration is
 * unavailable. This will be removed in a future major version.
 *
 * @param server The Hapi server to attach the error handler to
 */
export declare function setupHapiErrorHandler(server: unknown): Promise<void>;
export {};
//# sourceMappingURL=index.d.ts.map