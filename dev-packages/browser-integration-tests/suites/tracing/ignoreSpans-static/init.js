import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      idleTimeout: 3000,
      finalTimeout: 3000,
      childSpanTimeout: 3000,
    }),
  ],
  ignoreSpans: [/ignore/],
  tracesSampleRate: 1,
  debug: true,
});

const waitFor = time => new Promise(resolve => setTimeout(resolve, time));

BugTrack.startSpanManual(
  {
    name: 'take-me',
  },
  async span => {
    await waitFor(500);
    span.end();
  },
);

BugTrack.startSpanManual(
  {
    name: 'ignore-me',
  },
  async span => {
    await waitFor(1500);
    span.end();
  },
);

BugTrack.startSpanManual(
  {
    name: 'ignore-me-too',
  },
  async span => {
    await waitFor(2500);
    span.end();
  },
);
