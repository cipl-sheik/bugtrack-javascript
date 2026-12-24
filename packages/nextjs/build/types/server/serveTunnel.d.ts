import type { ServerTunnelOptions } from '@bugtrack/core';
/**
 * Lets your server forward the events of a browser SDK set up with `tunnel: true` to BugTrack, so ad-blockers can't
 * drop them.
 *
 * On Vercel, the tunnel requests are served by the generated Next.js route instead of being intercepted. By default
 * only envelopes for the server's own DSN are forwarded.
 */
export declare function serveTunnelIntegration(options?: ServerTunnelOptions): import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=serveTunnel.d.ts.map