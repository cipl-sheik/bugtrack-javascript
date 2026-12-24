import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      detectRedirects: false,
    }),
  ],
  tracesSampleRate: 1,
});

// Navigate to a new page to abort the pageload
// We have to wait >300ms to avoid the redirect handling
setTimeout(() => {
  window.history.pushState({}, '', '/sub-page');
}, 500);
