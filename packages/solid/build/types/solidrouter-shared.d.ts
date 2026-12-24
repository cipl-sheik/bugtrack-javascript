import { browserTracingIntegration } from '@bugtrack/browser';
import type { Integration } from '@bugtrack/core';
/** The parts of a Solid Router location the span updates read. Shared by Solid Router 1 and 2. */
export interface RouterLocation {
    pathname: string;
    search?: string;
    hash?: string;
}
/** The parts of a Solid Router route match the span updates read. Shared by Solid Router 1 and 2. */
export interface RouterMatch {
    route: {
        pattern: string;
    };
    params: Record<string, string | undefined>;
}
/**
 * Starts navigation spans and names the active root span after the matched route.
 * The router wrappers call `onBeforeLeave` from `useBeforeLeave` and `onRouteChange` from an effect
 * that tracks the location and the route matches.
 */
export declare function createRouterSpanUpdater(): {
    onBeforeLeave: (to: string | number) => void;
    onRouteChange: (location: RouterLocation, matches: RouterMatch[]) => void;
};
declare function _solidRouterBrowserTracingIntegration(options?: Parameters<typeof browserTracingIntegration>[0]): Integration;
/**
 * A browser tracing integration that uses Solid Router to instrument navigations.
 */
export declare const solidRouterBrowserTracingIntegration: typeof _solidRouterBrowserTracingIntegration;
export {};
//# sourceMappingURL=solidrouter-shared.d.ts.map