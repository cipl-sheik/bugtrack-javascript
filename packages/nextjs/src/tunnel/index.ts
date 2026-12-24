import { handleTunnelRequest } from '@bugtrack/core';

export interface CreateBugTrackTunnelRouteOptions {
  /**
   * DSNs whose envelopes the route forwards, in addition to the DSN of the server SDK. It rejects envelopes for other
   * DSNs with a 403. Defaults to the DSNs `serveTunnelIntegration` allows.
   */
  allowedDsns?: string[];
}

type TunnelRouteHandler = (request: Request) => Promise<Response>;

/**
 * Creates a route handler for the `tunnelRoute`, like `POST`, but with your own DSN allowlist.
 *
 * In most cases, use `export { POST } from '@bugtrack/nextjs/tunnel'` instead. Use this function only if the route must
 * accept DSNs other than the one of the server SDK, for example a different browser DSN.
 *
 * @example
 * ```ts
 * // app/bugtrack-tunnel/route.ts
 * import { createBugTrackTunnelRoute } from '@bugtrack/nextjs/tunnel';
 *
 * export const { POST } = createBugTrackTunnelRoute({
 *   allowedDsns: ['https://public@o0.ingest.bugtrack.io/0'],
 * });
 * ```
 *
 * @deprecated Set `tunnel: true` in the browser `BugTrack.init` and add `serveTunnelIntegration({ allowedDsns })` to the
 * server `BugTrack.init` instead.
 */
export function createBugTrackTunnelRoute(options: CreateBugTrackTunnelRouteOptions = {}): { POST: TunnelRouteHandler } {
  const allowedDsns = options.allowedDsns?.length ? options.allowedDsns.map(dsn => dsn.trim()) : undefined;

  return {
    POST: request => handleTunnelRequest(request, { allowedDsns }),
  };
}

/**
 * Route handler of the managed tunnel on Vercel, which `withBugTrackConfig` writes to `app/bugtrack-tunnel/route.js` in
 * Vercel builds. It forwards BugTrack envelopes to BugTrack, but not the request headers (such as cookies).
 *
 * It accepts envelopes for the DSN of the server SDK, and the DSNs `serveTunnelIntegration` allows. Your own
 * `app/bugtrack-tunnel/route.ts` with it is used instead of the generated one.
 *
 * Don't add this file to an app that only uses the Pages Router: with an `app` directory, Next.js no longer serves your
 * `pages/404`. There, `withBugTrackConfig` writes an API route to `pages/api/bugtrack-tunnel.js` instead.
 *
 * @example
 * ```ts
 * // app/bugtrack-tunnel/route.ts
 * export { POST } from '@bugtrack/nextjs/tunnel';
 * ```
 */
export const POST: TunnelRouteHandler = request => handleTunnelRequest(request);
