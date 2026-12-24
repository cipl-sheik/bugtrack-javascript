import type { NextConfigObject, BugTrackBuildOptions } from '../types';
/** The values that the client, server and edge bundles read to enable the managed tunnel for the `tunnelRoute`. */
export type TunnelRouteInjectedValues = {
    _bugtrackTunnelRoute: string;
} | Record<string, never>;
/**
 * Returns the tunnel route handler file relative to `projectDir` (for example `app/bugtrack-tunnel/route.ts`), or
 * `undefined` if the project has none.
 *
 * Route groups are not searched: the file must be directly in `app/bugtrack-tunnel/` or `src/app/bugtrack-tunnel/`.
 */
export declare function findTunnelRouteHandlerFile(pageExtensions?: string[], projectDir?: string): string | undefined;
/**
 * Returns the `tunnelRoute` for the client, server and edge bundles: the fixed path with the `basePath`, or `'true'`
 * for the path derived from the DSN. Returns no values if there is no tunnel route, or if it cannot work (static
 * export).
 */
export declare function getTunnelRouteInjectedValues(userNextConfig: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions | undefined): TunnelRouteInjectedValues;
/**
 * Makes the managed tunnel reachable on Vercel, which serves unknown paths without running the app. Writes the tunnel
 * route if the app has none: a route handler, or an API route if there is no `app` directory. Rewrites envelope requests
 * on paths the app doesn't serve to it, so the derived path and a fixed one both reach it.
 *
 * Only runs in `next build` on Vercel, whose build checkout is thrown away afterwards. `vercel dev` sets `VERCEL`
 * locally too, so `next dev` and development builds skip it to keep the file out of the repo.
 */
export declare function setUpManagedTunnelVercelRoute(userNextConfig: NextConfigObject, projectDir?: string): void;
//# sourceMappingURL=tunnel.d.ts.map