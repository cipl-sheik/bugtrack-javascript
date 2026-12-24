import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  // in browser TwP means not setting tracesSampleRate but adding browserTracingIntegration,
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracePropagationTargets: ['http://bugtrack-test-site.example'],
  propagateTraceparent: true,
});
