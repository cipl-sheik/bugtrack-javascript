import type { BunOptions } from '@bugtrack/bun';
import { debug } from '@bugtrack/core';
import { init } from './sdk';
import { applyHonoPatches, createHonoRequestMiddleware, type BugTrackHonoMiddlewareOptions } from '@bugtrack/server-utils';
import type { Env, Hono, MiddlewareHandler } from 'hono';

export interface HonoBunOptions extends BunOptions, BugTrackHonoMiddlewareOptions {}

/**
 * BugTrack middleware for Hono running in a Bun runtime environment.
 */
export const bugtrack = <E extends Env>(app: Hono<E>, options: HonoBunOptions): MiddlewareHandler => {
  options.debug && debug.log('Initialized BugTrack Hono middleware (Bun)');

  init(options);

  applyHonoPatches(app);

  return createHonoRequestMiddleware({ runtime: 'bun', shouldHandleError: options.shouldHandleError });
};
