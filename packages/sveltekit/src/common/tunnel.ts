import type { Options } from '@bugtrack/core';
import { applyBrowserTunnelDefaults, GLOBAL_OBJ } from '@bugtrack/core';

/** Set by `bugtrackSvelteKit()` to the app's `paths.base`. */
export const TUNNEL_BASE_PATH_GLOBAL = '__bugtrack_sveltekit_base_path';

/**
 * Returns the app's `paths.base`, once a module `bugtrackSvelteKit()` prepends it to has loaded.
 */
export function getTunnelBasePath(): string | undefined {
  return (GLOBAL_OBJ as { [TUNNEL_BASE_PATH_GLOBAL]?: string })[TUNNEL_BASE_PATH_GLOBAL];
}

/**
 * Sends to the managed tunnel under the app's base path, which SvelteKit requires for every request it handles.
 * A `basePath` the user set wins.
 */
export function applyTunnelBasePath(options: Pick<Options, 'tunnel'>): void {
  options.tunnel = applyBrowserTunnelDefaults(options.tunnel, { basePath: getTunnelBasePath() });
}
