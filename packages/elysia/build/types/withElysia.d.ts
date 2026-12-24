import type { AnyElysia, ErrorContext } from 'elysia';
interface ElysiaHandlerOptions {
    shouldHandleError?: (context: ErrorContext) => boolean;
}
/**
 * Integrate BugTrack with an Elysia app for error handling, request context,
 * and tracing. Returns the app instance for chaining.
 *
 * Should be called at the **start** of the chain before defining routes.
 *
 * @param app The Elysia instance
 * @param options Configuration options
 * @returns The same Elysia instance for chaining
 *
 * @example
 * ```javascript
 * import * as BugTrack from '@bugtrack/elysia';
 * import { Elysia } from 'elysia';
 *
 * BugTrack.withElysia(new Elysia())
 *   .get('/', () => 'Hello World')
 *   .listen(3000);
 * ```
 */
export declare function withElysia<T extends AnyElysia>(app: T, options?: ElysiaHandlerOptions): T;
export {};
//# sourceMappingURL=withElysia.d.ts.map