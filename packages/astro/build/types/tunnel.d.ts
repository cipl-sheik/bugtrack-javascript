import type { Options } from '@bugtrack/core';
/** Set by the BugTrack Astro integration from the `base` and `trailingSlash` config. */
export declare const TUNNEL_OPTIONS_GLOBAL = "__bugtrack_astro_tunnel_options";
/**
 * Serves the managed tunnel under the app's base path and with Astro's trailing slash policy, which Astro enforces
 * before any middleware runs. Options the user set win.
 */
export declare function applyAstroTunnelOptions(options: Pick<Options, 'tunnel'>): void;
//# sourceMappingURL=tunnel.d.ts.map