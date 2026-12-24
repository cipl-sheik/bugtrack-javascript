import type { RouteProvider } from '@bugtrack/react';
/**
 * A route provider backed by the route manifests Next.js injects at build time.
 *
 * Both manifests are on the global object before `BugTrack.init` runs, so this needs no router and no
 * tracing integration: registering it is what lets anything else in the SDK name a route.
 */
export declare function createNextRouteProvider(): RouteProvider;
//# sourceMappingURL=routeProvider.d.ts.map