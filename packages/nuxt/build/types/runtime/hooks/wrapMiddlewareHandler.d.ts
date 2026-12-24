import type { EventHandler, EventHandlerObject } from 'h3';
/**
 * Wraps a middleware handler with BugTrack instrumentation.
 *
 * @param handler The middleware handler.
 * @param fileName The name of the middleware file.
 */
export declare function wrapMiddlewareHandlerWithBugTrack<THandler extends EventHandler | EventHandlerObject>(handler: THandler, fileName: string): THandler;
//# sourceMappingURL=wrapMiddlewareHandler.d.ts.map