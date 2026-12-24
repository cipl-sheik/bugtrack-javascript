import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracePropagationTargets: ['http://bugtrack-test-site.example'],
  tracesSampleRate: 1,
});

// fetch directly after init
fetch('http://bugtrack-test-site.example/0');
