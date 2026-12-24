import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  debug: true,
  // We assert on metric contents, not when they are sent, so a shorter flush interval avoids unnecessary waiting.
  _flushInterval: 100,
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration(), BugTrack.elementTimingIntegration()],
  tracesSampleRate: 1,
});
