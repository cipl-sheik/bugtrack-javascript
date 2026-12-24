import type { BrowserOptions as ReactBrowserOptions } from '@bugtrack/react';
/**
 * Applies the managed tunnel route from `bugtrackTanstackStart({ tunnelRoute: ... })` unless the user already
 * configured an explicit runtime `tunnel` option in `BugTrack.init()`, then serves the tunnel under the base path
 * Start routes on. A `basePath` the user set wins.
 */
export declare function applyTunnelRouteOption(options: ReactBrowserOptions): void;
//# sourceMappingURL=tunnelRoute.d.ts.map