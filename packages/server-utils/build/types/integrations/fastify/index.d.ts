import type { FastifyHookName, FastifyReply, FastifyRequest } from './types';
/**
 * Options for the Fastify integration.
 *
 * `shouldHandleError` - Callback method deciding whether error should be captured and sent to BugTrack
 *
 * `instrumentHooks` - Selects the hooks that get a span
 *
 * @example
 *
 * ```javascript
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.fastifyIntegration({
 *       shouldHandleError(_error, _request, reply) {
 *         return reply.statusCode >= 500;
 *       },
 *     });
 *   },
 * });
 * ```
 *
 */
interface FastifyIntegrationOptions {
    /**
     * Callback method deciding whether error should be captured and sent to BugTrack
     * @param error Captured Fastify error
     * @param request Fastify request (or any object containing at least method, routeOptions.url, and routerPath)
     * @param reply Fastify reply (or any object containing at least statusCode)
     */
    shouldHandleError: (error: Error, request: FastifyRequest, reply: FastifyReply) => boolean;
    /**
     * Selects the hooks that get a span. Use it when the spans for your hooks clutter the trace.
     *
     * - `true`: every hook gets a span.
     * - `false`: no hook gets a span.
     * - A list of hook names, for example `['preHandler']`: only these hooks get a span.
     *
     * This applies to the hooks that you add with `fastify.addHook()` and to the hooks that you set
     * on a route. The spans for the route handler and the not-found handler stay. Your hooks still
     * run as before. Prefer this option to `ignoreSpans` for hook spans, because it adds no overhead
     * to a request.
     *
     * @default true
     *
     * @example
     * ```javascript
     * // No spans for hooks.
     * BugTrack.fastifyIntegration({ instrumentHooks: false });
     *
     * // Spans only for `preHandler` hooks.
     * BugTrack.fastifyIntegration({ instrumentHooks: ['preHandler'] });
     * ```
     */
    instrumentHooks: boolean | FastifyHookName[];
}
/**
 * Adds BugTrack tracing instrumentation for [Fastify](https://fastify.dev/).
 * This integration supports Fastify v3.21.0-v6.
 *
 * For more information, see the [fastify documentation](https://docs.bugtrack.io/platforms/javascript/guides/fastify/).
 *
 * @example
 * ```javascript
 * const BugTrack = require('@bugtrack/node');
 *
 * BugTrack.init({
 *   integrations: [BugTrack.fastifyIntegration()],
 * })
 * ```
 */
export declare const fastifyIntegration: (args_0?: Partial<FastifyIntegrationOptions> | undefined) => import("@bugtrack/core").Integration & {
    name: "Fastify";
};
/**
 * No-op kept so existing `setupFastifyErrorHandler(app)` calls keep working.
 * `fastifyIntegration` captures errors on its own.
 *
 * @deprecated Remove this call. To filter errors, set `shouldHandleError` on `fastifyIntegration` instead.
 */
export declare function setupFastifyErrorHandler(_fastify: unknown): void;
export {};
//# sourceMappingURL=index.d.ts.map