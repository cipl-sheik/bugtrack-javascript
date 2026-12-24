import { captureException } from '@bugtrack/browser';
import type { ErrorInfo } from 'react';
type ReactErrorInfo = {
    componentStack?: string | null | undefined;
};
/**
 * Recurse through `error.cause` chain to set cause on an error.
 */
export declare function setCause(error: Error & {
    cause?: Error;
}, cause: Error): void;
/**
 * Captures an error that was thrown by a React ErrorBoundary or React root.
 *
 * @param error The error to capture.
 * @param errorInfo The errorInfo provided by React.
 * @param hint Optional additional data to attach to the BugTrack event.
 * @returns the id of the captured BugTrack event.
 */
export declare function captureReactException(error: any, { componentStack }: ReactErrorInfo, hint?: Parameters<typeof captureException>[1]): string;
/**
 * Creates an error handler that can be used with the `onCaughtError`, `onUncaughtError`,
 * and `onRecoverableError` options in `createRoot` and `hydrateRoot` React DOM methods.
 *
 * @param callback An optional callback that will be called after the error is captured.
 * Use this to add custom handling for errors.
 *
 * The type of `errorInfo` comes from the place where the handler is used. Thus the callback gets the error info
 * type of the root option, for example with `errorBoundary` in `onCaughtError`.
 *
 * @example
 *
 * ```JavaScript
 * const root = createRoot(container, {
 *  onCaughtError: BugTrack.reactErrorHandler(),
 *  onUncaughtError: BugTrack.reactErrorHandler((error, errorInfo) => {
 *    console.warn('Caught error', error, errorInfo.componentStack);
 *  });
 * });
 * ```
 */
export declare function reactErrorHandler<T extends ReactErrorInfo = ErrorInfo>(callback?: (error: any, errorInfo: T, eventId: string) => void): (error: any, errorInfo: T) => void;
export {};
//# sourceMappingURL=error.d.ts.map