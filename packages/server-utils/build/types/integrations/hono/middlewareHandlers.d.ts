import type { Context } from './honoTypes';
import { type HonoRuntime } from './connInfo';
import { type BugTrackHonoMiddlewareOptions } from './types';
/**
 * Request handler for Hono framework.
 *
 * Returns a function that gives the route that names the request at the time of the call.
 */
export declare function requestHandler(context: Context, runtime: HonoRuntime): () => string | undefined;
/**
 * Names a request after the route of the app that another app passed it to
 * (`app.all('*', c => innerApp.fetch(c.req.raw))`).
 *
 * Returns a function that gives the route that names the request at the time of the call.
 */
export declare function passedRequestHandler(context: Context): () => string | undefined;
/**
 * Response handler for Hono framework
 */
export declare function responseHandler(context: Context, shouldHandleError?: BugTrackHonoMiddlewareOptions['shouldHandleError']): void;
/**
 * Captures an unhandled context error, gated by the user's `shouldHandleError` (or the default).
 *
 * A deduplicated middleware calls it directly to report the error of its own context — e.g. the inner
 * context of an internal `.request()` whose route threw but whose failed response the outer handler
 * swallowed.
 */
export declare function captureContextError(context: Context, shouldHandleError?: BugTrackHonoMiddlewareOptions['shouldHandleError']): void;
//# sourceMappingURL=middlewareHandlers.d.ts.map