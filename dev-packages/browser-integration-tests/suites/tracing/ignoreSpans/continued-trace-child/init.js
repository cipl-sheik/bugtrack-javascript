import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  ignoreSpans: [/ignored-click-listener/],
  parentSpanIsAlwaysRootSpan: false,
  tracePropagationTargets: ['bugtrack-test-external.io'],
  tracesSampleRate: 0,
});
