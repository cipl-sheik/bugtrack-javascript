import type { BrowserOptions } from '@bugtrack/react';
/**
 * Sends events through the managed tunnel when `withBugTrackConfig` has a `tunnelRoute`, unless `BugTrack.init` sets its
 * own `tunnel`. A fixed path goes in as `path`, so the browser sends the envelope content type the Vercel rewrite
 * matches, and gets the framework's trailing slash default like any other managed tunnel.
 */
export declare function applyTunnelRouteOption(options: BrowserOptions): void;
//# sourceMappingURL=tunnelRoute.d.ts.map