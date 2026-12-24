import { debug } from '@bugtrack/core';
import type { DenoOptions } from '@bugtrack/deno';
import { init } from './sdk';
import {
  applyHonoPatches,
  createHonoRequestMiddleware,
  type BugTrackHonoMiddlewareOptions,
} from '@bugtrack/server-utils/no-diagnostic-channels';
import type { Env, Hono, MiddlewareHandler } from 'hono';

export interface HonoDenoOptions extends DenoOptions, BugTrackHonoMiddlewareOptions {}

/**
 * BugTrack middleware for Hono running in a Deno runtime environment.
 */
export const bugtrack = <E extends Env>(app: Hono<E>, options: HonoDenoOptions): MiddlewareHandler => {
  options.debug && debug.log('Initialized BugTrack Hono middleware (Deno)');

  init(options);

  applyHonoPatches(app);

  return createHonoRequestMiddleware({ runtime: 'deno', shouldHandleError: options.shouldHandleError });
};
