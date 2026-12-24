import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      enableReportPageLoaded: true,
      // Otherwise, the navigation right after the pageload start counts as a redirect
      detectRedirects: false,
    }),
  ],
  tracesSampleRate: 1,
});

const pageloadPropagationContext = BugTrack.getCurrentScope().getPropagationContext();
window._pageloadSampleRand = pageloadPropagationContext.sampleRand;

// Record which trace the scope holds when the pageload span envelope is sent
BugTrack.getClient().on('beforeEnvelope', envelope => {
  const isSpanEnvelope = envelope[1].some(([itemHeader]) => itemHeader.type === 'span');
  if (isSpanEnvelope && envelope[0].trace?.trace_id === pageloadPropagationContext.traceId) {
    window._scopeTraceIdOnPageloadFlush = BugTrack.getCurrentScope().getPropagationContext().traceId;
  }
});

// End the pageload span and start a new trace in the same tick, so both happen before the pageload span is flushed
BugTrack.reportPageLoaded();
window.history.pushState({}, '', '/sub-page');
