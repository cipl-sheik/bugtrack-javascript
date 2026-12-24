import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  integrations: [
    BugTrack.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false }),
    BugTrack.featureFlagsIntegration(),
  ],
});
