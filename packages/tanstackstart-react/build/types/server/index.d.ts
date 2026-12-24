import type { Integration } from '@bugtrack/core';
export * from '@bugtrack/node';
export { init } from './sdk';
export { wrapFetchWithBugTrack } from './wrapFetchWithBugTrack';
export { wrapMiddlewaresWithBugTrack } from './middleware';
export { bugtrackGlobalRequestMiddleware, bugtrackGlobalFunctionMiddleware } from './globalMiddleware';
export { addReleaseMetaTag as _INTERNAL_addReleaseMetaTag } from './releaseMetaTag';
export { createBugTrackTunnelRoute, registerBugTrackServerTunnelRoute, setTunnelRoute } from './tunnelRoute';
/**
 * A no-op stub of the replay integration for the server. Router setup code is shared between client and server,
 * so this stub is needed to prevent build errors during SSR bundling.
 */
export declare const replayIntegration: (_options?: Record<string, unknown> | undefined) => Integration & {
    name: string;
};
/**
 * A no-op stub of the browser tracing integration for the server. Router setup code is shared between client and server,
 * so this stub is needed to prevent build errors during SSR bundling.
 */
export declare function tanstackRouterBrowserTracingIntegration(_router: unknown, options?: Record<string, unknown>): Integration;
/**
 * A passthrough error boundary for the server that doesn't depend on any react. Error boundaries don't catch SSR errors
 * so they should simply be a passthrough.
 */
export declare const ErrorBoundary: (props: React.PropsWithChildren<unknown>) => React.ReactNode;
/**
 * A passthrough error boundary wrapper for the server that doesn't depend on any react. Error boundaries don't catch
 * SSR errors so they should simply be a passthrough.
 */
export declare function withErrorBoundary<P extends Record<string, any>>(WrappedComponent: React.ComponentType<P>): React.FC<P>;
//# sourceMappingURL=index.d.ts.map