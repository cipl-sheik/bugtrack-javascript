import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

// In the browser, "tracing without performance" (TwP) means enabling `browserTracingIntegration`
// but not setting `tracesSampleRate`.
BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracePropagationTargets: ['http://bugtrack-test-site.example'],
});
