import type { ServerTunnelOptions } from '@bugtrack/core';
/**
 * The path of the tunnel route handler (`app/bugtrack-tunnel/route.ts`).
 * Users create the file at this path, so the value is a public contract.
 */
export declare const TUNNEL_ROUTE_HANDLER_PATH = "/bugtrack-tunnel";
/**
 * The `tunnelRoute` of `withBugTrackConfig`, which `withBugTrackConfig` injects: the fixed tunnel path with the `basePath`,
 * or `true` for the path derived from the DSN. The client bundle reads it from `env`. On the server, `@bugtrack/nextjs` is
 * external, so `env` isn't inlined there and it reads the injected global instead.
 */
export declare function getInjectedTunnelRoute(): string | true | undefined;
/**
 * The managed tunnel the `tunnelRoute` enables on the server, like `serveTunnelIntegration` with these options. A fixed
 * path already has the `basePath`.
 */
export declare function getTunnelRouteServerOptions(): Omit<ServerTunnelOptions, 'basePath'> | undefined;
/**
 * Returns true when `pathname` is exactly the BugTrack tunnel route or a sub-path
 * (`tunnelPath` + `/...`). A plain `startsWith(tunnelPath)` is unsafe: e.g. tunnel
 * `/api/t` must not match `/api/things`.
 */
export declare function isPathnameUnderBugTrackTunnelRoute(pathname: string, tunnelPath: string): boolean;
/**
 * Returns a pattern for the request targets (path and query) of the tunnel paths: a path, with an optional trailing
 * slash and any query. It must never match more than the tunnel paths, see GHSA-mchm-gjx6-7h55.
 */
export declare function getTunnelRouteRequestPattern(tunnelPaths: string[]): RegExp;
//# sourceMappingURL=tunnelPathnameMatch.d.ts.map