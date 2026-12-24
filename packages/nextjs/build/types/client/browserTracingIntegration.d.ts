import type { Integration } from '@bugtrack/core';
import { browserTracingIntegration as originalBrowserTracingIntegration } from '@bugtrack/react';
declare function _browserTracingIntegration(options?: Parameters<typeof originalBrowserTracingIntegration>[0]): Integration;
/**
 * Traces pageloads and navigations in Next.js apps (App Router and Pages Router), with spans named after the route.
 */
export declare const browserTracingIntegration: typeof _browserTracingIntegration;
export {};
//# sourceMappingURL=browserTracingIntegration.d.ts.map