import type { Context, SerializedTraceData } from '@bugtrack/core';
import type { CapturedErrorContext } from 'nitropack/types';
import type { NuxtRenderHTMLContext } from 'nuxt/app';
import type { ComponentPublicInstance } from 'vue';
/**
 * Reads the request method and path off the event Nitro passes to its `error` hook.
 *
 * h3 v1 (Nitro v2) exposes `method` and `path` getters. h3 v2 (Nitro v3) has neither: the method lives
 * on the web `Request` in `req`, and the path on the parsed `url`.
 */
export declare function getEventRequestInfo(event: unknown): {
    method?: string;
    path?: string;
};
/**
 *  Extracts the relevant context information from the error context (H3Event in Nitro Error)
 *  and created a structured context object.
 */
export declare function extractErrorContext(errorContext: CapturedErrorContext | undefined): Context;
/**
 * Adds BugTrack tracing <meta> tags to the returned html page.
 *
 * Exported only for testing
 */
export declare function addBugTrackTracingMetaTags(head: NuxtRenderHTMLContext['head'], traceData?: SerializedTraceData): void;
/**
 * Whether the app created this 3xx or 4xx error on purpose, for example with `createError({ statusCode: 404 })`.
 *
 * h3 and Nuxt (since 4.6.4) wrap any other thrown error, such as a failed upstream request, and set `unhandled: true`.
 */
export declare function isExpectedHttpError(error: object): boolean;
/**
 *  Reports an error to BugTrack. This function is similar to `attachErrorHandler` in `@bugtrack/vue`.
 *  The Nuxt SDK does not register an error handler, but uses the Nuxt error hooks to report errors.
 *
 *  We don't want to use the error handling from `@bugtrack/vue` as it wraps the existing error handler, which leads to a 500 error: https://github.com/bugtrack/bugtrack-javascript/issues/12515
 */
export declare function reportNuxtError(options: {
    error: unknown;
    instance?: ComponentPublicInstance | null;
    info?: string;
}): void;
//# sourceMappingURL=utils.d.ts.map