import { feedbackAsyncIntegration } from './feedbackAsync';

export * from './index.bundle.base';

export {
  getActiveSpan,
  getRootSpan,
  getSpanDescendants,
  setMeasurement,
  startNewTrace,
  withActiveSpan,
  logger,
  consoleLoggingIntegration,
  metrics,
  spanStreamingIntegration,
} from '@bugtrack/core';
export { startSpan, startInactiveSpan, startSpanManual } from '@bugtrack/core/browser';

export {
  browserTracingCoreIntegration,
  browserTracingIntegration,
  startBrowserTracingNavigationSpan,
  startBrowserTracingPageLoadSpan,
} from './tracing/browserTracingIntegration';
export { isBotUserAgent } from '@bugtrack/browser-utils';
export { elementTimingIntegration } from '@bugtrack/browser-utils';
export { reportPageLoaded } from './tracing/reportPageLoaded';
export { setActiveSpanInBrowser } from './tracing/setActiveSpan';

export { fetchStreamPerformanceIntegration } from './integrations/fetchStreamPerformance';
export { webVitalsIntegration } from './integrations/webVitals';
export { longTasksIntegration } from './integrations/longTasks';
export { resourcesIntegration } from './integrations/resources';
export { fetchTracingIntegration } from './integrations/fetchTracing';
export { xhrTracingIntegration } from './integrations/xhrTracing';
export { linkedTracesIntegration } from './integrations/linkedTraces';

export { getFeedback, sendFeedback } from '@bugtrack/feedback';

export { feedbackAsyncIntegration as feedbackAsyncIntegration, feedbackAsyncIntegration as feedbackIntegration };

export { replayIntegration, getReplay } from '@bugtrack/replay';
