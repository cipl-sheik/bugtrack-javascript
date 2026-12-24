import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  ignoreSpans: [/ignore/, { op: 'ignored-op' }],
  parentSpanIsAlwaysRootSpan: false,
  tracesSampleRate: 1,
});
