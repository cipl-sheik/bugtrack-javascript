import type { createReadableStreamFromReadable } from '@react-router/node';
import type { ReactNode } from 'react';
import type { HandleRequestWithMiddleware, HandleRequestWithoutMiddleware, BugTrackHandleRequestBaseOptions, BugTrackWebStreamHandleRequestOptions } from './handleRequestTypes';
type RenderToPipeableStreamOptions = {
    [key: string]: unknown;
    onShellReady?: () => void;
    onAllReady?: () => void;
    onShellError?: (error: unknown) => void;
    onError?: (error: unknown) => void;
};
type RenderToPipeableStreamResult = {
    pipe: (destination: NodeJS.WritableStream) => void;
    abort: () => void;
};
type RenderToPipeableStreamFunction = (node: ReactNode, options: RenderToPipeableStreamOptions) => RenderToPipeableStreamResult;
export interface BugTrackHandleRequestOptions extends BugTrackHandleRequestBaseOptions {
    /**
     * React's renderToPipeableStream function from 'react-dom/server'
     */
    renderToPipeableStream: RenderToPipeableStreamFunction;
    /**
     * createReadableStreamFromReadable from '@react-router/node'
     */
    createReadableStreamFromReadable: typeof createReadableStreamFromReadable;
}
/**
 * A complete BugTrack-instrumented handleRequest implementation that handles both
 * route parametrization and trace meta tag injection.
 *
 * Pass `renderToReadableStream` (Web Streams) instead of `renderToPipeableStream` to use the Web Streams variant.
 *
 * @param options Configuration options
 * @returns A BugTrack-instrumented handleRequest function
 */
export declare function createBugTrackHandleRequest(options: BugTrackHandleRequestOptions): HandleRequestWithoutMiddleware & HandleRequestWithMiddleware;
export declare function createBugTrackHandleRequest(options: BugTrackWebStreamHandleRequestOptions): HandleRequestWithoutMiddleware & HandleRequestWithMiddleware;
export {};
//# sourceMappingURL=createBugTrackHandleRequest.d.ts.map