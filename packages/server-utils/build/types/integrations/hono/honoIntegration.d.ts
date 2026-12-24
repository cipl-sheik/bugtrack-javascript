import type { Env, Hono, MiddlewareHandler } from './honoTypes';
import type { BugTrackHonoMiddlewareOptions } from './types';
export interface HonoIntegrationOptions extends BugTrackHonoMiddlewareOptions {
}
/**
 * Manually instruments a Hono app and returns the BugTrack request/response middleware to register
 * first: `app.use(honoMiddleware(app))`.
 *
 * Only needed when neither the BugTrack runtime hook nor the bundler plugin is active — otherwise
 * {@link honoIntegration} does this automatically. Safe to combine with the automatic instrumentation
 * (request handling is deduplicated per request, `applyPatches` is idempotent). `BugTrack.init(...)`
 * must still be called separately.
 */
export declare function honoMiddleware<E extends Env>(app: Hono<E>, options?: HonoIntegrationOptions): MiddlewareHandler;
/**
 * Adds tracing and error capture for Hono apps (`hono` >=4 <6), without extra middleware. Requires the BugTrack runtime
 * hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const honoIntegration: (options?: HonoIntegrationOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Hono";
};
//# sourceMappingURL=honoIntegration.d.ts.map