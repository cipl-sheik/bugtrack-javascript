import type { BugTrackGlobalFunctionMiddleware, BugTrackGlobalRequestMiddleware } from '../common/types';
/**
 * Global request middleware that captures errors from API route requests.
 * Should be added as the first entry in the `requestMiddleware` array of `createStart()`.
 */
export declare const bugtrackGlobalRequestMiddleware: BugTrackGlobalRequestMiddleware;
/**
 * Global function middleware that creates a span for each server function invocation and captures its errors.
 * Should be added as the first entry in the `functionMiddleware` array of `createStart()`.
 */
export declare const bugtrackGlobalFunctionMiddleware: BugTrackGlobalFunctionMiddleware;
//# sourceMappingURL=globalMiddleware.d.ts.map