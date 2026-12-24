import type { RouteProvider } from '@bugtrack/browser';
/**
 * A route provider backed by the `bugtrack-route-name` meta tag the Astro middleware injects.
 *
 * Unlike a manifest-backed provider this is not a matcher: the document only ever describes the page
 * it rendered, so a URL other than the current one resolves to `undefined` rather than a guess.
 *
 * The tag does track client-side navigations. Astro's `ClientRouter` swaps it during
 * `astro:after-swap`, at the same moment `location` changes, so reading it per call stays correct
 * across soft navigations and back/forward. It is only stale *during* a navigation, before the swap,
 * which is why `resolveRoute` refuses to answer for anything but the current path.
 */
export declare function createAstroRouteProvider(): RouteProvider;
//# sourceMappingURL=routeProvider.d.ts.map