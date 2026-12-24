import type { NodeOptions } from '@bugtrack/node';
import { type BugTrackHonoMiddlewareOptions } from '@bugtrack/server-utils';
import type { Env, Hono, MiddlewareHandler } from 'hono';
export interface HonoNodeOptions extends NodeOptions {
}
/**
 * BugTrack middleware for Hono applications running in a Node.js environment.
 *
 * This middleware enhances your Hono application by automatically instrumenting incoming requests and outgoing responses.
 * It also applies the necessary patches to ensure BugTrack captures execution context correctly in Node.js.
 *
 * **Note:** You must initialize BugTrack separately before using this middleware. Typically, this is done by calling `BugTrack.init()` in an `instrument.ts` file and loading it via the Node `--import` flag.
 */
export declare const bugtrack: <E extends Env>(app: Hono<E>, options?: BugTrackHonoMiddlewareOptions) => MiddlewareHandler;
//# sourceMappingURL=middleware.d.ts.map