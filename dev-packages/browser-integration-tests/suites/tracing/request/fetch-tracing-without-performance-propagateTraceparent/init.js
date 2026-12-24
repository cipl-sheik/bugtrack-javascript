import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracePropagationTargets: ['http://bugtrack-test-site.example'],
  // no tracesSampleRate defined means TWP mode
  propagateTraceparent: true,
});
