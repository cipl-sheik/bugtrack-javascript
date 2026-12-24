import type { RouteProvider } from '@bugtrack/browser';
import type { Route } from './router';
import type { Vue } from './types';
type ResolvedLocation = Route | {
    route: Route;
};
interface InstalledRouter {
    resolve?: (to: string) => ResolvedLocation;
    /** Vue Router 4+ */
    options?: {
        history?: {
            base?: string;
        };
    };
    /** Vue Router 3 */
    mode?: string;
    history?: {
        base?: string;
    };
}
/**
 * Builds a route provider from a `vue-router` instance, however the SDK got hold of one.
 *
 * The router is looked up per call rather than captured once, because `app.use(router)` may run
 * either side of `BugTrack.init()` and only the app itself is guaranteed to exist by then.
 */
export declare function createVueRouteProvider(getRouter: () => InstalledRouter | undefined): RouteProvider;
/**
 * Reads the router `vue-router` installed onto a Vue app.
 */
export declare function getRouterFromApp(app: Vue | Vue[] | undefined): InstalledRouter | undefined;
/**
 * Vue 2 only exposes the router on instances, not on the constructor passed to `init`, so this picks it
 * up from the root instance (`new Vue({ router })`) as it is created.
 */
export declare function captureRouterFromVue(Vue: Vue): () => InstalledRouter | undefined;
export {};
//# sourceMappingURL=routeProvider.d.ts.map