import type { Options } from '@bugtrack/core';
import { applyBrowserTunnelDefaults, GLOBAL_OBJ } from '@bugtrack/core';

/** Holds the app's `server.baseURL` on SolidStart 1 servers. Set by the server bundle and the `instrument.server` file. */
export const TUNNEL_BASE_PATH_GLOBAL = '__bugtrack_solidstart_base_path';

declare const __BUGTRACK_SOLIDSTART_TUNNEL_BASE_PATH__: string | undefined;

/**
 * Returns the app's base path without a trailing slash. The build defines it where it bundles the SDK: in the browser
 * and in the SolidStart 2 server. The SolidStart 1 server loads the SDK as an external module and reads the global.
 */
export function getBasePath(): string {
  return typeof __BUGTRACK_SOLIDSTART_TUNNEL_BASE_PATH__ !== 'undefined'
    ? __BUGTRACK_SOLIDSTART_TUNNEL_BASE_PATH__
    : ((GLOBAL_OBJ as { [TUNNEL_BASE_PATH_GLOBAL]?: string })[TUNNEL_BASE_PATH_GLOBAL] ?? '');
}

/**
 * Serves the browser's managed tunnel under the app's base path, which `withBugTrack` (SolidStart 1) or
 * `bugtrackSolidStart` (SolidStart 2) defines at build time. A `basePath` the user set wins.
 */
export function applyTunnelBasePath(options: Pick<Options, 'tunnel'>): void {
  options.tunnel = applyBrowserTunnelDefaults(options.tunnel, { basePath: getBasePath() });
}
