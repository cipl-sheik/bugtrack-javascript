import type { Options } from '@bugtrack/core';
/** Set by `bugtrackSvelteKit()` to the app's `paths.base`. */
export declare const TUNNEL_BASE_PATH_GLOBAL = "__bugtrack_sveltekit_base_path";
/**
 * Returns the app's `paths.base`, once a module `bugtrackSvelteKit()` prepends it to has loaded.
 */
export declare function getTunnelBasePath(): string | undefined;
/**
 * Sends to the managed tunnel under the app's base path, which SvelteKit requires for every request it handles.
 * A `basePath` the user set wins.
 */
export declare function applyTunnelBasePath(options: Pick<Options, 'tunnel'>): void;
//# sourceMappingURL=tunnel.d.ts.map