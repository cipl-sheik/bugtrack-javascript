import type { BunOptions } from '@bugtrack/bun';
import { type BugTrackHonoMiddlewareOptions } from '@bugtrack/server-utils';
import type { Env, Hono, MiddlewareHandler } from 'hono';
export interface HonoBunOptions extends BunOptions, BugTrackHonoMiddlewareOptions {
}
/**
 * BugTrack middleware for Hono running in a Bun runtime environment.
 */
export declare const bugtrack: <E extends Env>(app: Hono<E>, options: HonoBunOptions) => MiddlewareHandler;
//# sourceMappingURL=middleware.d.ts.map