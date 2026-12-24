import type { Client, Integration, Options, StackParser } from '@bugtrack/core';
import type { AnyErrorHandler } from './common/handleErrorTypes';
import type * as clientSdk from './client';
import type * as serverSdk from './server';
export * from './client';
export * from './server';
export * from './worker';
export { bugtrackHandle } from './server';
export { initCloudflareBugTrackHandle } from './worker';
/** Initializes BugTrack SvelteKit SDK */
export declare function init(options: Options | clientSdk.BrowserOptions | serverSdk.NodeOptions): Client | undefined;
export declare function handleErrorWithBugTrack<T extends AnyErrorHandler>(handleError?: T): T;
/**
 * Wrap a universal load function (e.g. +page.js or +layout.js) with BugTrack functionality
 *
 * Usage:
 *
 * ```js
 * // +page.js
 *
 * import { wrapLoadWithBugTrack }
 *
 * export const load = wrapLoadWithBugTrack((event) => {
 *   // your load code
 * });
 * ```
 *
 * @param origLoad SvelteKit user defined universal `load` function
 */
export declare function wrapLoadWithBugTrack<T extends (...args: any) => any>(origLoad: T): T;
export declare const linkedErrorsIntegration: typeof clientSdk.linkedErrorsIntegration;
export declare const consoleIntegration: typeof serverSdk.consoleIntegration;
export declare const contextLinesIntegration: typeof clientSdk.contextLinesIntegration;
export declare const startSpan: typeof clientSdk.startSpan;
export declare const startSpanManual: typeof clientSdk.startSpanManual;
export declare const startInactiveSpan: typeof clientSdk.startInactiveSpan;
export declare const withStaticSpan: typeof clientSdk.withStaticSpan;
export declare const withStreamedSpan: typeof clientSdk.withStreamedSpan;
export declare const vercelAIIntegration: typeof serverSdk.vercelAIIntegration;
export declare const serveTunnelIntegration: typeof serverSdk.serveTunnelIntegration;
export declare const getDefaultIntegrations: (options: Options) => Integration[];
export declare const defaultStackParser: StackParser;
export declare function close(timeout?: number): PromiseLike<boolean>;
export declare function flush(timeout?: number): PromiseLike<boolean>;
export declare function lastEventId(): string | undefined;
export declare function trackComponent(options: clientSdk.TrackingOptions): ReturnType<typeof clientSdk.trackComponent>;
export declare const logger: typeof clientSdk.logger | typeof serverSdk.logger;
export declare const growthbookIntegration: typeof clientSdk.growthbookIntegration;
export declare const launchDarklyIntegration: typeof clientSdk.launchDarklyIntegration;
export declare const buildLaunchDarklyFlagUsedHandler: typeof clientSdk.buildLaunchDarklyFlagUsedHandler;
export declare const openFeatureIntegration: typeof clientSdk.openFeatureIntegration;
export declare const OpenFeatureIntegrationHook: typeof clientSdk.OpenFeatureIntegrationHook;
export declare const statsigIntegration: typeof clientSdk.statsigIntegration;
export declare const unleashIntegration: typeof clientSdk.unleashIntegration;
//# sourceMappingURL=index.types.d.ts.map