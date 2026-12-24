import { URL_PATH } from '@bugtrack/conventions/attributes';
import type { ServerTunnelOptions } from '@bugtrack/core';
import { dsnToString, escapeStringForRegex, getClient, handleTunnelRequest } from '@bugtrack/core';
import { forwardTunnelRequest, setTunnelDefaults } from '@bugtrack/core/server';

const registeredTunnelRoutePaths = new Set<string>();

/**
 * Drops the incoming `http.server` transaction for a tunnel route by matching its request path (the
 * `url.path` attribute, set at span creation, so it works for static and streamed lifecycles).
 * Called at server startup for the managed route and from the handler (self-registration) otherwise.
 */
export function registerBugTrackServerTunnelRoute(path: string): void {
  // Dedupe: the route module can be re-evaluated (HMR, multiple import paths).
  if (registeredTunnelRoutePaths.has(path)) {
    return;
  }

  const client = getClient();
  if (!client) {
    return;
  }

  registeredTunnelRoutePaths.add(path);

  const options = client.getOptions();
  options.ignoreSpans = [
    ...(options.ignoreSpans ?? []),
    { attributes: { [URL_PATH]: new RegExp(`^${escapeStringForRegex(path)}(?:[/?#]|$)`) } },
  ];
}

export interface CreateBugTrackTunnelRouteOptions {
  allowedDsns?: string[];
}

type BugTrackTunnelRouteHandlerContext = {
  request: Request;
};

type BugTrackTunnelRoute = {
  handlers: {
    POST: (context: BugTrackTunnelRouteHandlerContext) => Promise<Response>;
  };
};

/**
 * Creates a TanStack Start server route configuration for tunneling BugTrack envelopes.
 *
 * @example
 * ```ts
 * import { createFileRoute } from '@tanstack/react-router';
 * import * as BugTrack from '@bugtrack/tanstackstart-react';
 *
 * export const Route = createFileRoute('/monitoring')({
 *   server: BugTrack.createBugTrackTunnelRoute({
 *     allowedDsns: ['https://public@o0.ingest.bugtrack.io/0'],
 *   }),
 * });
 * ```
 */
export function createBugTrackTunnelRoute(options: CreateBugTrackTunnelRouteOptions): BugTrackTunnelRoute {
  return {
    handlers: {
      POST: async ({ request }) => {
        // Self-register the path so the tunnel route's own transaction is dropped: at span-end for the
        // static path, and at span-start for subsequent streamed requests. The first streamed request
        // still leaks here (this runs after its span was sampled); managed routes avoid even that via
        // the startup registration.
        registerBugTrackServerTunnelRoute(new URL(request.url).pathname);

        const allowedDsnsFromOptions = options.allowedDsns?.length ? options.allowedDsns : undefined;

        const allowedDsns =
          allowedDsnsFromOptions ??
          (() => {
            const client = getClient();
            const dsn = client?.getDsn();
            return dsn ? [dsnToString(dsn)] : undefined;
          })();

        if (!allowedDsns) {
          return new Response(
            'Tunnel route requires BugTrack server SDK initialized with a DSN, or pass allowedDsns explicitly.',
            { status: 500 },
          );
        }

        return handleTunnelRequest(request, { allowedDsns });
      },
    },
  };
}

/**
 * Enables the managed tunnel when the server entry loads, which the runtime then answers. The `bugtrackTanstackStart`
 * Vite plugin calls this from the app's server entry, with its `tunnelRoute` and the base path Start routes on.
 *
 * `tunnelRoute` enables the managed tunnel on every server client the same way `serveTunnelIntegration` does, unless
 * that integration is set up too, and the tunnel is then served from the client's config like in every other SDK.
 *
 * @internal Only the code the Vite plugin generates calls this, so its parameters can change at any time.
 */
export function setTunnelRoute(tunnelRoute?: ServerTunnelOptions, basePath?: string): void {
  // Requests still carry Start's base path, so the tunnel is served under it.
  setTunnelDefaults({ tunnel: tunnelRoute, forward: forwardTunnelRequest, basePath });
}
