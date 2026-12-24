export * from './server';
export { captureRemixErrorBoundaryError, withBugTrack, browserTracingIntegration } from './client';
export { ErrorBoundary } from '@bugtrack/react';

export { createRemixRouteManifest } from './config/createRemixRouteManifest';
export type { CreateRemixRouteManifestOptions } from './config/createRemixRouteManifest';

export type { BugTrackMetaArgs } from './utils/types';
export type { RouteManifest, RouteInfo } from './config/remixRouteManifest';
