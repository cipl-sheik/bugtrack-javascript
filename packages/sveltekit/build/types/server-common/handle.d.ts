import type { Handle, ResolveOptions } from './handleTypes';
export type BugTrackHandleOptions = {
    /**
     * Controls whether the SDK should capture errors and traces in requests that don't belong to a
     * route defined in your SvelteKit application.
     *
     * By default, this option is set to `false` to reduce noise (e.g. bots sending random requests to your server).
     *
     * Set this option to `true` if you want to monitor requests events without a route. This might be useful in certain
     * scenarios, for instance if you registered other handlers that handle these requests.
     * If you set this option, you might want adjust the the transaction name in the `beforeSendTransaction`
     * callback of your server-side `BugTrack.init` options. You can also use `beforeSendTransaction` to filter out
     * transactions that you still don't want to be sent to BugTrack.
     *
     * @default false
     */
    handleUnknownRoutes?: boolean;
    /**
     * Controls if `bugtrackHandle` should inject a script tag into the page that enables instrumentation
     * of `fetch` calls in `load` functions.
     *
     * @default true
     */
    injectFetchProxyScript?: boolean;
};
export declare const FETCH_PROXY_SCRIPT = "\n    const f = window.fetch;\n    if(f){\n      window._bugtrackFetchProxy = function(...a){return f(...a)}\n      window.fetch = function(...a){return window._bugtrackFetchProxy(...a)}\n    }\n";
/**
 * Adds BugTrack tracing <meta> tags to the returned html page.
 * Adds BugTrack fetch proxy script to the returned html page if enabled in options.
 *
 * Exported only for testing
 */
export declare function addBugTrackCodeToPage(options: {
    injectFetchProxyScript: boolean;
    isVercelIsrRender?: boolean;
    /** When the request started, in seconds. Kit calls `transformPageChunk` only after the whole render. */
    requestStart: number;
}): NonNullable<ResolveOptions['transformPageChunk']>;
/**
 * We only need to inject the fetch proxy script for SvelteKit versions < 2.16.0.
 * Exported only for testing.
 */
export declare function isFetchProxyRequired(version: string): boolean;
/**
 * A SvelteKit handle function that wraps the request for BugTrack error and
 * performance monitoring.
 *
 * Usage:
 * ```
 * // src/hooks.server.ts
 * import { bugtrackHandle } from '@bugtrack/sveltekit';
 *
 * export const handle = bugtrackHandle();
 *
 * // Optionally use the `sequence` function to add additional handlers.
 * // export const handle = sequence(bugtrackHandle(), yourCustomHandler);
 * ```
 */
export declare function bugtrackHandle(handlerOptions?: BugTrackHandleOptions): Handle;
//# sourceMappingURL=handle.d.ts.map