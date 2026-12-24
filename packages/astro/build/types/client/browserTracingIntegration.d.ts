import { browserTracingIntegration as originalBrowserTracingIntegration } from '@bugtrack/browser';
import type { Integration } from '@bugtrack/core';
declare function _browserTracingIntegration(options?: Parameters<typeof originalBrowserTracingIntegration>[0]): Integration;
/**
 * Traces pageloads and navigations in Astro apps, with spans named after the route.
 */
export declare const browserTracingIntegration: typeof _browserTracingIntegration;
export {};
//# sourceMappingURL=browserTracingIntegration.d.ts.map