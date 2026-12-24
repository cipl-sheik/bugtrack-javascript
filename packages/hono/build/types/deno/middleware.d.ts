import type { DenoOptions } from '@bugtrack/deno';
import { type BugTrackHonoMiddlewareOptions } from '@bugtrack/server-utils/no-diagnostic-channels';
import type { Env, Hono, MiddlewareHandler } from 'hono';
export interface HonoDenoOptions extends DenoOptions, BugTrackHonoMiddlewareOptions {
}
/**
 * BugTrack middleware for Hono running in a Deno runtime environment.
 */
export declare const bugtrack: <E extends Env>(app: Hono<E>, options: HonoDenoOptions) => MiddlewareHandler;
//# sourceMappingURL=middleware.d.ts.map