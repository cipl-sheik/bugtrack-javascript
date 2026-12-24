import type { RouteDefinition, RouterInstance } from '@solidjs/router';
export { solidRouterBrowserTracingIntegration } from '../solidrouter-shared';
/**
 * Instruments a Solid Router 2 instance (the return value of `createRouter`) to create navigation spans
 * and name pageload and navigation spans after the matched route. On the server, it names the
 * `http.server` span after the matched route.
 *
 * The returned router keeps every property of the original instance (`match`, `paths`, ...).
 */
export declare function withBugTrackRouterRouting<R extends RouterInstance<readonly RouteDefinition[]>>(Router: R): R;
//# sourceMappingURL=solidrouter.d.ts.map