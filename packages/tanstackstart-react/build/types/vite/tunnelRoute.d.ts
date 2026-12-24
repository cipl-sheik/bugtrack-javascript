import type { ServerTunnelOptions } from '@bugtrack/core';
import type { Plugin } from 'vite';
export type TunnelRouteOptions = true | string | {
    /**
     * A list of DSNs that are allowed to use the managed tunnel route.
     *
     * If omitted or empty, the tunnel route will derive the allowed DSN from the active server BugTrack SDK at runtime.
     */
    allowedDsns?: string[];
    /**
     * Controls the public route path used by the managed tunnel route.
     *
     * If omitted, the path is derived from the DSN at runtime, the same way `BugTrack.init({ tunnel: true })` does.
     */
    path?: string;
};
/**
 * Maps `tunnelRoute` onto the options `serveTunnelIntegration` takes, so both are served the same way.
 */
export declare function normalizeTunnelRouteOptions(options: TunnelRouteOptions): ServerTunnelOptions;
/**
 * Tells the client SDK which tunnel to use. The runtime serves it.
 */
export declare function makeTunnelRoutePlugin(options: TunnelRouteOptions, debug?: boolean): Plugin;
/**
 * Reads the base path TanStack Start routes on and hands it to the client SDK and the server entry, so the
 * managed tunnel is served under it without the user repeating it. Start resolves it from `router.basepath`, or from
 * Vite's `base`, and defines it for every environment. This runs after Start's own `config` hook to see that define.
 */
export declare function makeTunnelBasePathPlugin(): {
    plugin: Plugin;
    getBasePath: () => string;
};
/**
 * Enables `tunnelRoute` when the TanStack Start server entry loads, under the base path Start routes on. The runtime
 * then answers the tunnel requests before Start's own request middleware and routing.
 *
 * With a `release`, the server entry also sets it for the server SDK and writes it into each page for the client SDK.
 */
export declare function makeServerEntryTunnelPlugin(tunnelRoute: TunnelRouteOptions | undefined, getBasePath: () => string, release?: string): Plugin;
//# sourceMappingURL=tunnelRoute.d.ts.map