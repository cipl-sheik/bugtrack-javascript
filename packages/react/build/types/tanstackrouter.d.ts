import { browserTracingIntegration as originalBrowserTracingIntegration } from '@bugtrack/browser';
import type { Integration } from '@bugtrack/core';
/**
 * Traces pageloads and navigations with TanStack Router (`@tanstack/react-router` >=1.64.0).
 *
 * @param router A TanStack Router `Router` instance that should be used for routing instrumentation.
 * @param options BugTrack browser tracing configuration.
 */
export declare function tanstackRouterBrowserTracingIntegration(router: any, // This is `any` because we don't want any type mismatches if TanStack Router changes their types
options?: Parameters<typeof originalBrowserTracingIntegration>[0]): Integration;
//# sourceMappingURL=tanstackrouter.d.ts.map