import type { HandleRequestWithMiddleware, HandleRequestWithoutMiddleware, BugTrackWebStreamHandleRequestOptions } from './handleRequestTypes';
/**
 * Web Streams variant of `createBugTrackHandleRequest`, for runtimes without Node streams (e.g. Cloudflare Workers).
 * Must not import any Node.js modules.
 */
export declare function createBugTrackHandleRequestWebStream(options: BugTrackWebStreamHandleRequestOptions): HandleRequestWithoutMiddleware & HandleRequestWithMiddleware;
//# sourceMappingURL=createBugTrackHandleRequestWebStream.d.ts.map