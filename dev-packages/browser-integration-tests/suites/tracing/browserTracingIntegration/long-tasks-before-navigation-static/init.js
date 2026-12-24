import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      enableLongAnimationFrame: false,
      instrumentPageLoad: false,
      enableInp: false,
    }),
  ],
  tracesSampleRate: 1,
});
