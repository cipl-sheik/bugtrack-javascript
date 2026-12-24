import type { Event, Primitive } from '@bugtrack/core';
interface GlobalHandlersOptions {
    /**
     * Capture uncaught errors, which the browser reports through the global `error` event.
     *
     * @default true
     */
    onerror?: boolean;
    /**
     * Capture promise rejections without a rejection handler, which the browser reports through the
     * global `unhandledrejection` event.
     *
     * @default true
     */
    onunhandledrejection?: boolean;
}
/**
 * Captures uncaught errors and unhandled promise rejections.
 *
 * This integration is enabled by default.
 *
 * Disable when: You most likely don't want to disable this integration! Be careful:
 * BugTrack will no longer capture uncaught errors and unhandled promise rejections.
 * Only disable this integration if you don't want uncaught errors in BugTrack, or you reliably capture them yourself.
 * Manually caught errors do not count as unhandled in {@link https://docs.bugtrack.io/product/releases/health/ release health} by default.
 * Stack traces can also get shorter, because this integration raises `Error.stackTraceLimit` to 50.
 *
 * @see https://docs.bugtrack.io/platforms/javascript/configuration/integrations/globalhandlers/ (pick your platform e.g. Next.js)
 */
export declare const globalHandlersIntegration: (options?: GlobalHandlersOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "GlobalHandlers";
};
/**
 *
 */
export declare function _getUnhandledRejectionError(error: unknown): unknown;
/**
 * Create an event from a promise rejection where the `reason` is a primitive.
 *
 * @param reason: The `reason` property of the promise rejection
 * @returns An Event object with an appropriate `exception` value
 */
export declare function _eventFromRejectionWithPrimitive(reason: Primitive): Event;
/**
 * Adds a frame built from the error location when the event has none.
 */
export declare function _enhanceEventWithInitialFrame(event: Event, url: string | undefined, lineno: number | undefined, colno: number | undefined): Event;
export {};
//# sourceMappingURL=globalhandlers.d.ts.map