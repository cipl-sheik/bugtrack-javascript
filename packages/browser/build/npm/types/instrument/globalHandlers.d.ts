import type { HandlerDataError, HandlerDataUnhandledRejection } from '@bugtrack/core';
/**
 * Add a handler for errors that reach the global `error` event.
 *
 * @hidden
 */
export declare function addGlobalErrorHandler(handler: (data: HandlerDataError) => void): void;
/**
 * Add a handler for rejections that reach the global `unhandledrejection` event.
 *
 * @hidden
 */
export declare function addGlobalUnhandledRejectionHandler(handler: (data: HandlerDataUnhandledRejection) => void): void;
/**
 * Trigger the global error handlers for an `error` event, as if it had just been dispatched on the global object.
 * The CDN loader uses this to replay errors it buffered before the SDK was loaded.
 *
 * @hidden
 */
export declare function triggerGlobalErrorHandlers(event: Event): void;
/**
 * Trigger the global unhandled rejection handlers for an `unhandledrejection` event, as if it had just been
 * dispatched on the global object. The CDN loader uses this to replay rejections it buffered before the SDK was loaded.
 *
 * @hidden
 */
export declare function triggerGlobalUnhandledRejectionHandlers(event: Event): void;
//# sourceMappingURL=globalHandlers.d.ts.map