import { browserTracingIntegration as originalBrowserTracingIntegration } from '@bugtrack/browser';
import type { Integration } from '@bugtrack/core';
import type { AnyRouter } from '@tanstack/vue-router';
/**
 * Traces pageloads and navigations with TanStack Router (`@tanstack/vue-router` >=1.64.0).
 *
 * @param router A TanStack Router `Router` instance that should be used for routing instrumentation.
 * @param options BugTrack browser tracing configuration.
 */
export declare function tanstackRouterBrowserTracingIntegration<R extends AnyRouter>(router: R, options?: Parameters<typeof originalBrowserTracingIntegration>[0]): Integration;
//# sourceMappingURL=tanstackrouter.d.ts.map