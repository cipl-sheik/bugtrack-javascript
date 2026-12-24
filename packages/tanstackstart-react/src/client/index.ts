// import/export got a false positive, and affects most of our index barrel files
// can be removed once following issue is fixed: https://github.com/import-js/eslint-plugin-import/issues/703
/* eslint-disable import/export */
import type {
  BugTrackGlobalFunctionMiddleware,
  BugTrackGlobalRequestMiddleware,
  TanStackMiddlewareBase,
} from '../common/types';
import type { CreateBugTrackTunnelRouteOptions } from '../server/tunnelRoute';

export * from '@bugtrack/react';

export { init } from './sdk';

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent build errors.
 */
export function wrapMiddlewaresWithBugTrack<T extends TanStackMiddlewareBase>(middlewares: Record<string, T>): T[] {
  return Object.values(middlewares);
}

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent rendering errors.
 */
export const bugtrackGlobalRequestMiddleware: BugTrackGlobalRequestMiddleware = {
  '~types': undefined as unknown as BugTrackGlobalRequestMiddleware['~types'],
  _types: undefined as unknown as BugTrackGlobalRequestMiddleware['_types'],
  options: {},
};

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent rendering errors.
 */
export const bugtrackGlobalFunctionMiddleware: BugTrackGlobalFunctionMiddleware = {
  '~types': undefined as unknown as BugTrackGlobalFunctionMiddleware['~types'],
  _types: undefined as unknown as BugTrackGlobalFunctionMiddleware['_types'],
  options: {},
};

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent rendering errors.
 */
export function createBugTrackTunnelRoute(_options: CreateBugTrackTunnelRouteOptions): {
  handlers: {
    POST: () => Promise<Response>;
  };
} {
  return {
    handlers: {
      POST: async () => new Response(null, { status: 500 }),
    },
  };
}

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed so the managed tunnel route module
 * can statically import it (the call is server-guarded and tree-shaken from the client bundle).
 */
export function registerBugTrackServerTunnelRoute(_path: string): void {}

/**
 * No-op stub for client-side builds. The server entry that calls it only runs on the server.
 *
 * @internal
 */
export function setTunnelRoute(_tunnelRoute?: unknown, _basePath?: string): void {}
