import type { AppLoadContext, EntryContext, RouterContextProvider } from 'react-router';
type OriginalHandleRequestWithoutMiddleware = (request: Request, responseStatusCode: number, responseHeaders: Headers, routerContext: EntryContext, loadContext: AppLoadContext) => Promise<unknown>;
type OriginalHandleRequestWithMiddleware = (request: Request, responseStatusCode: number, responseHeaders: Headers, routerContext: EntryContext, loadContext: RouterContextProvider) => Promise<unknown>;
/**
 * Wraps the original handleRequest function to add BugTrack instrumentation.
 *
 * @param originalHandle - The original handleRequest function to wrap
 * @returns A wrapped version of the handle request function with BugTrack instrumentation
 */
export declare function wrapBugTrackHandleRequest(originalHandle: OriginalHandleRequestWithoutMiddleware): OriginalHandleRequestWithoutMiddleware;
/**
 * Wraps the original handleRequest function to add BugTrack instrumentation.
 *
 * @param originalHandle - The original handleRequest function to wrap
 * @returns A wrapped version of the handle request function with BugTrack instrumentation
 */
export declare function wrapBugTrackHandleRequest(originalHandle: OriginalHandleRequestWithMiddleware): OriginalHandleRequestWithMiddleware;
export {};
//# sourceMappingURL=wrapBugTrackHandleRequest.d.ts.map