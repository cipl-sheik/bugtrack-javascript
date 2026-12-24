import type { Options } from '@bugtrack/core';
/**
 * Holds `app.baseURL`. Set by the generated client config plugin (runtime value) and server runtime-flags module
 * (build-time value).
 */
export declare const NUXT_BASE_PATH_GLOBAL = "__bugtrack_nuxt_base_path";
/**
 * Serves the managed tunnel under the app's `app.baseURL`, which a proxy in front of the app may be the only path
 * forwarded to it. It's read from runtime config, so a `NUXT_APP_BASE_URL` set at runtime is honoured too.
 * A `basePath` the user set wins.
 */
export declare function applyNuxtTunnelBasePath(options: Pick<Options, 'tunnel'>): void;
//# sourceMappingURL=tunnel.d.ts.map