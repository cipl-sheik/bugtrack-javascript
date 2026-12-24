import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracePropagationTargets: ['bugtrack-test-Site.example/String', /^http:\/\/bugtrack-test-site\.EXAMPLE\/regex/],
  tracesSampleRate: 1,
});
