// For use in cloudflare workers and other edge environments
//
// These are essentially the same as the node server exports, but using imports from @bugtrack/core
// instead of @bugtrack/node.
//
// This is expected to be used together with something like the @bugtrack/cloudflare package, to initialize BugTrack
// in the worker.
//
// -------------------------
// SvelteKit SDK exports:
export { handleErrorWithBugTrack } from '../server-common/handleError';
export { wrapLoadWithBugTrack, wrapServerLoadWithBugTrack } from '../server-common/load';
export { bugtrackHandle } from '../server-common/handle';
export { initCloudflareBugTrackHandle } from './cloudflare';
export { wrapServerRouteWithBugTrack } from '../server-common/serverRoute';

// Re-export some functions from Cloudflare SDK
export {
  addBreadcrumb,
  addEventProcessor,
  addIntegration,
  captureCheckIn,
  captureConsoleIntegration,
  captureEvent,
  captureException,
  captureFeedback,
  captureMessage,
  close,
  consoleLoggingIntegration,
  continueTrace,
  createTransport,
  dedupeIntegration,
  extraErrorDataIntegration,
  flush,
  functionToStringIntegration,
  getActiveSpan,
  getClient,
  getCurrentScope,
  getDefaultIntegrations,
  getGlobalScope,
  getIsolationScope,
  getRootSpan,
  getSpanDescendants,
  getSpanStatusFromHttpCode,
  getTraceData,
  getTraceMetaTags,
  isInitialized,
  isEnabled,
  lastEventId,
  linkedErrorsIntegration,
  logger,
  metrics,
  requestDataIntegration,
  rewriteFramesIntegration,
  Scope,
  SDK_VERSION,
  // oxlint-disable-next-line typescript/no-deprecated
  SEMANTIC_ATTRIBUTE_BUGTRACK_OP,
  // oxlint-disable-next-line typescript/no-deprecated
  SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN,
  SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE,
  setContext,
  setCurrentClient,
  setExtra,
  setExtras,
  setHttpStatus,
  setMeasurement,
  setTag,
  setTags,
  setAttribute,
  setAttributes,
  setUser,
  spanToBaggageHeader,
  spanToStaticSpanJSON,
  spanToJSON,
  spanToTraceHeader,
  startInactiveSpan,
  startNewTrace,
  bindScopeToEmitter,
  suppressTracing,
  startSpan,
  startSpanManual,
  trpcMiddleware,
  serveTunnelIntegration,
  getTunnelPath,
  handleTunnelRequest,
  handleTunnelRequestIfMatched,
  isTunnelRequest,
  withActiveSpan,
  withIsolationScope,
  withMonitor,
  withScope,
  withStaticSpan,
  // oxlint-disable-next-line typescript/no-deprecated
  withStreamedSpan,
  supabaseIntegration,
  instrumentSupabaseClient,
  zodErrorsIntegration,
  featureFlagsIntegration,
  vercelAIIntegration,
  type FeatureFlagsIntegration,
} from '@bugtrack/cloudflare';

/**
 * Tracks the Svelte component's initialization and mounting operation as well as
 * updates and records them as spans. These spans are only recorded on the client-side.
 * Sever-side, during SSR, this function will not record any spans.
 */
export function trackComponent(_options?: unknown): void {
  // no-op on the server side
}
