import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      // To avoid having this test run for 15s
      childSpanTimeout: 4000,
    }),
  ],
  defaultIntegrations: false,
  tracesSampleRate: 1,
});

const activeSpan = BugTrack.getActiveSpan();
BugTrack.startInactiveSpan({
  name: 'pageload-child-span',
  onlyIfParent: true,
  // Set this to ensure we do not discard this span due to timeout
  startTime: activeSpan && BugTrack.spanToJSON(activeSpan).start_timestamp,
});
