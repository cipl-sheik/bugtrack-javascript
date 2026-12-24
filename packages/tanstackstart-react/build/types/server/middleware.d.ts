import type { TanStackMiddlewareBase } from '../common/types';
export declare const BUGTRACK_INTERNAL = "__BUGTRACK_INTERNAL__";
/**
 * Wraps multiple TanStack Start middlewares with BugTrack instrumentation.
 * Object keys are used as span names to avoid users having to specify this manually.
 *
 * @example
 * ```ts
 * import { wrapMiddlewaresWithBugTrack } from '@bugtrack/tanstackstart-react';
 *
 * const wrappedMiddlewares = wrapMiddlewaresWithBugTrack({
 *   authMiddleware,
 *   loggingMiddleware,
 * });
 *
 * createServerFn().middleware(wrappedMiddlewares)
 * ```
 *
 * @param middlewares - An object containing middlewares
 * @returns An array of wrapped middlewares
 */
export declare function wrapMiddlewaresWithBugTrack<T extends TanStackMiddlewareBase>(middlewares: Record<string, T>): T[];
//# sourceMappingURL=middleware.d.ts.map