import type { ServerTunnelOptions } from '@bugtrack/core';
import { escapeStringForRegex, GLOBAL_OBJ } from '@bugtrack/core';

const globalWithInjectedValues = GLOBAL_OBJ as typeof GLOBAL_OBJ & {
  _bugtrackTunnelRoute?: string;
};

/**
 * The path of the tunnel route handler (`app/bugtrack-tunnel/route.ts`).
 * Users create the file at this path, so the value is a public contract.
 */
export const TUNNEL_ROUTE_HANDLER_PATH = '/bugtrack-tunnel';

/**
 * The `tunnelRoute` of `withBugTrackConfig`, which `withBugTrackConfig` injects: the fixed tunnel path with the `basePath`,
 * or `true` for the path derived from the DSN. The client bundle reads it from `env`. On the server, `@bugtrack/nextjs` is
 * external, so `env` isn't inlined there and it reads the injected global instead.
 */
export function getInjectedTunnelRoute(): string | true | undefined {
  const tunnelRoute = process.env._bugtrackTunnelRoute || globalWithInjectedValues._bugtrackTunnelRoute;
  if (!tunnelRoute) {
    return undefined;
  }

  return tunnelRoute === 'true' ? true : tunnelRoute;
}

/**
 * The managed tunnel the `tunnelRoute` enables on the server, like `serveTunnelIntegration` with these options. A fixed
 * path already has the `basePath`.
 */
export function getTunnelRouteServerOptions(): Omit<ServerTunnelOptions, 'basePath'> | undefined {
  const tunnelRoute = getInjectedTunnelRoute();
  if (!tunnelRoute) {
    return undefined;
  }

  return tunnelRoute === true ? {} : { path: tunnelRoute };
}

/**
 * Returns true when `pathname` is exactly the BugTrack tunnel route or a sub-path
 * (`tunnelPath` + `/...`). A plain `startsWith(tunnelPath)` is unsafe: e.g. tunnel
 * `/api/t` must not match `/api/things`.
 */
export function isPathnameUnderBugTrackTunnelRoute(pathname: string, tunnelPath: string): boolean {
  return pathname === tunnelPath || pathname.startsWith(`${tunnelPath}/`);
}

/**
 * Returns a pattern for the request targets (path and query) of the tunnel paths: a path, with an optional trailing
 * slash and any query. It must never match more than the tunnel paths, see GHSA-mchm-gjx6-7h55.
 */
export function getTunnelRouteRequestPattern(tunnelPaths: string[]): RegExp {
  return new RegExp(`^(?:${tunnelPaths.map(escapeStringForRegex).join('|')})/?(?:\\?|$)`);
}
