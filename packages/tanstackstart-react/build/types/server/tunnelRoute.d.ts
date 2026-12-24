import type { ServerTunnelOptions } from '@bugtrack/core';
/**
 * Drops the incoming `http.server` transaction for a tunnel route by matching its request path (the
 * `url.path` attribute, set at span creation, so it works for static and streamed lifecycles).
 * Called at server startup for the managed route and from the handler (self-registration) otherwise.
 */
export declare function registerBugTrackServerTunnelRoute(path: string): void;
export interface CreateBugTrackTunnelRouteOptions {
    allowedDsns?: string[];
}
type BugTrackTunnelRouteHandlerContext = {
    request: Request;
};
type BugTrackTunnelRoute = {
    handlers: {
        POST: (context: BugTrackTunnelRouteHandlerContext) => Promise<Response>;
    };
};
/**
 * Creates a TanStack Start server route configuration for tunneling BugTrack envelopes.
 *
 * @example
 * ```ts
 * import { createFileRoute } from '@tanstack/react-router';
 * import * as BugTrack from '@bugtrack/tanstackstart-react';
 *
 * export const Route = createFileRoute('/monitoring')({
 *   server: BugTrack.createBugTrackTunnelRoute({
 *     allowedDsns: ['https://public@o0.ingest.bugtrack.io/0'],
 *   }),
 * });
 * ```
 */
export declare function createBugTrackTunnelRoute(options: CreateBugTrackTunnelRouteOptions): BugTrackTunnelRoute;
/**
 * Enables the managed tunnel when the server entry loads, which the runtime then answers. The `bugtrackTanstackStart`
 * Vite plugin calls this from the app's server entry, with its `tunnelRoute` and the base path Start routes on.
 *
 * `tunnelRoute` enables the managed tunnel on every server client the same way `serveTunnelIntegration` does, unless
 * that integration is set up too, and the tunnel is then served from the client's config like in every other SDK.
 *
 * @internal Only the code the Vite plugin generates calls this, so its parameters can change at any time.
 */
export declare function setTunnelRoute(tunnelRoute?: ServerTunnelOptions, basePath?: string): void;
export {};
//# sourceMappingURL=tunnelRoute.d.ts.map