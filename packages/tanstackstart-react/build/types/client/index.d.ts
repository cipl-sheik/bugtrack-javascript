import type { BugTrackGlobalFunctionMiddleware, BugTrackGlobalRequestMiddleware, TanStackMiddlewareBase } from '../common/types';
import type { CreateBugTrackTunnelRouteOptions } from '../server/tunnelRoute';
export * from '@bugtrack/react';
export { init } from './sdk';
/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent build errors.
 */
export declare function wrapMiddlewaresWithBugTrack<T extends TanStackMiddlewareBase>(middlewares: Record<string, T>): T[];
/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent rendering errors.
 */
export declare const bugtrackGlobalRequestMiddleware: BugTrackGlobalRequestMiddleware;
/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent rendering errors.
 */
export declare const bugtrackGlobalFunctionMiddleware: BugTrackGlobalFunctionMiddleware;
/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent rendering errors.
 */
export declare function createBugTrackTunnelRoute(_options: CreateBugTrackTunnelRouteOptions): {
    handlers: {
        POST: () => Promise<Response>;
    };
};
/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed so the managed tunnel route module
 * can statically import it (the call is server-guarded and tree-shaken from the client bundle).
 */
export declare function registerBugTrackServerTunnelRoute(_path: string): void;
/**
 * No-op stub for client-side builds. The server entry that calls it only runs on the server.
 *
 * @internal
 */
export declare function setTunnelRoute(_tunnelRoute?: unknown, _basePath?: string): void;
//# sourceMappingURL=index.d.ts.map