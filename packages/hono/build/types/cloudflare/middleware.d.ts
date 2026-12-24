import { type CloudflareOptions } from '@bugtrack/cloudflare';
import { type BugTrackHonoMiddlewareOptions } from '@bugtrack/server-utils/no-diagnostic-channels';
import type { Env, Hono, MiddlewareHandler } from 'hono';
export interface HonoCloudflareOptions extends CloudflareOptions, BugTrackHonoMiddlewareOptions {
}
/**
 * BugTrack middleware for Hono on Cloudflare Workers.
 */
export declare function bugtrack<E extends Env>(app: Hono<E>, options: HonoCloudflareOptions | ((env: E['Bindings']) => HonoCloudflareOptions)): MiddlewareHandler;
//# sourceMappingURL=middleware.d.ts.map