import type { BrowserTunnelOptions, Options } from '@bugtrack/core';
import { applyBrowserTunnelDefaults, GLOBAL_OBJ } from '@bugtrack/core';

/** Set by the BugTrack Astro integration from the `base` and `trailingSlash` config. */
export const TUNNEL_OPTIONS_GLOBAL = '__bugtrack_astro_tunnel_options';

/**
 * Serves the managed tunnel under the app's base path and with Astro's trailing slash policy, which Astro enforces
 * before any middleware runs. Options the user set win.
 */
export function applyAstroTunnelOptions(options: Pick<Options, 'tunnel'>): void {
  const astroTunnelOptions = (GLOBAL_OBJ as { [TUNNEL_OPTIONS_GLOBAL]?: BrowserTunnelOptions })[TUNNEL_OPTIONS_GLOBAL];
  options.tunnel = applyBrowserTunnelDefaults(options.tunnel, astroTunnelOptions);
}
