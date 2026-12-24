import { applyBrowserTunnelDefaults, consoleSandbox } from '@bugtrack/core';
import type { BrowserOptions as ReactBrowserOptions } from '@bugtrack/react';

declare const __BUGTRACK_TANSTACKSTART_TUNNEL_ROUTE__: string | true | undefined;
declare const __BUGTRACK_TANSTACKSTART_TUNNEL_BASE_PATH__: string | undefined;

let hasWarnedAboutManagedTunnelRouteOverride = false;

/**
 * Applies the managed tunnel route from `bugtrackTanstackStart({ tunnelRoute: ... })` unless the user already
 * configured an explicit runtime `tunnel` option in `BugTrack.init()`, then serves the tunnel under the base path
 * Start routes on. A `basePath` the user set wins.
 */
export function applyTunnelRouteOption(options: ReactBrowserOptions): void {
  applyManagedTunnelRoute(options);

  const basePath =
    typeof __BUGTRACK_TANSTACKSTART_TUNNEL_BASE_PATH__ !== 'undefined' ? __BUGTRACK_TANSTACKSTART_TUNNEL_BASE_PATH__ : '';
  options.tunnel = applyBrowserTunnelDefaults(options.tunnel, { basePath });
}

function applyManagedTunnelRoute(options: ReactBrowserOptions): void {
  const managedTunnelRoute =
    typeof __BUGTRACK_TANSTACKSTART_TUNNEL_ROUTE__ !== 'undefined' ? __BUGTRACK_TANSTACKSTART_TUNNEL_ROUTE__ : undefined;

  if (!managedTunnelRoute) {
    return;
  }

  if (options.tunnel) {
    if (options.tunnel !== managedTunnelRoute && !hasWarnedAboutManagedTunnelRouteOverride) {
      hasWarnedAboutManagedTunnelRouteOverride = true;
      consoleSandbox(() => {
        console.warn(
          '[@bugtrack/tanstackstart-react] `BugTrack.init({ tunnel: ... })` overrides the managed `bugtrackTanstackStart({ tunnelRoute: ... })` route. Remove the runtime `tunnel` option if you want the managed tunnel route to be used.',
        );
      });
    }

    return;
  }

  options.tunnel = managedTunnelRoute;
}
