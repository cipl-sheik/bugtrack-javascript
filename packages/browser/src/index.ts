import { feedbackAsyncIntegration } from './feedbackAsync';
import { feedbackSyncIntegration } from './feedbackSync';

export * from './exports';

export { reportingObserverIntegration } from './integrations/reportingobserver';
export { httpClientIntegration } from './integrations/httpclient';
export { contextLinesIntegration } from './integrations/contextlines';
export { graphqlClientIntegration } from './integrations/graphqlClient';
export { viewHierarchyIntegration } from './integrations/view-hierarchy';

export { replayIntegration, getReplay } from '@bugtrack/replay';
export type {
  ReplayEventType,
  ReplayEventWithTime,
  ReplayBreadcrumbFrame,
  ReplayBreadcrumbFrameEvent,
  ReplayOptionFrameEvent,
  ReplayFrame,
  ReplayFrameEvent,
  ReplaySpanFrame,
  ReplaySpanFrameEvent,
} from '@bugtrack/replay';

export { replayCanvasIntegration } from '@bugtrack/replay-canvas';
export { feedbackAsyncIntegration, feedbackSyncIntegration, feedbackSyncIntegration as feedbackIntegration };
export { getFeedback, sendFeedback } from '@bugtrack/feedback';

export { defaultRequestInstrumentationOptions, instrumentOutgoingRequests } from './tracing/request';
export {
  browserTracingCoreIntegration,
  browserTracingIntegration,
  startBrowserTracingNavigationSpan,
  startBrowserTracingPageLoadSpan,
} from './tracing/browserTracingIntegration';
export { elementTimingIntegration, getAbsoluteUrl, isBotUserAgent } from '@bugtrack/browser-utils';
export { normalizeStringifyValue } from './normalizeStringifyValue';
export { reportPageLoaded } from './tracing/reportPageLoaded';
export { setActiveSpanInBrowser } from './tracing/setActiveSpan';
export { registerSpanErrorInstrumentation } from './tracing/spanErrorInstrumentation';
export { fetchStreamPerformanceIntegration } from './integrations/fetchStreamPerformance';
export { webVitalsIntegration } from './integrations/webVitals';
export { userTimingIntegration } from './integrations/usertiming';
export { bfcacheMetricsIntegration } from './integrations/bfcacheMetrics';
export {
  createCachedRouteProvider,
  createUrlRouteProvider,
  getRouteProvider,
  resolveCurrentRoute,
  resolveRoute,
  setRouteProvider,
} from '@bugtrack/browser-utils';
export type { CachedRouteProvider, RouteProvider } from '@bugtrack/browser-utils';
export { interactionsIntegration } from './integrations/interactions';
export { linkedTracesIntegration } from './integrations/linkedTraces';
export { longTasksIntegration } from './integrations/longTasks';
export { resourcesIntegration } from './integrations/resources';
export { fetchTracingIntegration } from './integrations/fetchTracing';
export { xhrTracingIntegration } from './integrations/xhrTracing';

export type { RequestInstrumentationOptions } from './tracing/request';
export {
  captureConsoleIntegration,
  extraErrorDataIntegration,
  experimentalReportSdkConfigIntegration,
  rewriteFramesIntegration,
  consoleLoggingIntegration,
  createConsolaReporter,
  getActiveSpan,
  getRootSpan,
  withActiveSpan,
  startNewTrace,
  bindScopeToEmitter,
  getSpanDescendants,
  setMeasurement,
  getSpanStatusFromHttpCode,
  setHttpStatus,
  makeMultiplexedTransport,
  MULTIPLEXED_TRANSPORT_EXTRA_KEY,
  moduleMetadataIntegration,
  supabaseIntegration,
  instrumentSupabaseClient,
  zodErrorsIntegration,
  thirdPartyErrorFilterIntegration,
  featureFlagsIntegration,
  logger,
  metrics,
  spanStreamingIntegration,
} from '@bugtrack/core';
export { startSpan, startInactiveSpan, startSpanManual } from '@bugtrack/core/browser';
export type { Span, FeatureFlagsIntegration } from '@bugtrack/core';
export { makeBrowserOfflineTransport } from './transports/offline';
export { browserProfilingIntegration } from './profiling/integration';
export { spotlightBrowserIntegration } from './integrations/spotlight';
export { cultureContextIntegration } from './integrations/culturecontext';
export { launchDarklyIntegration, buildLaunchDarklyFlagUsedHandler } from './integrations/featureFlags/launchdarkly';
export { openFeatureIntegration, OpenFeatureIntegrationHook } from './integrations/featureFlags/openfeature';
export { unleashIntegration } from './integrations/featureFlags/unleash';
export { growthbookIntegration } from './integrations/featureFlags/growthbook';
export { statsigIntegration } from './integrations/featureFlags/statsig';
export { diagnoseSdkConnectivity } from './diagnose-sdk';
export { webWorkerIntegration, registerWebWorker } from './integrations/webWorker';
