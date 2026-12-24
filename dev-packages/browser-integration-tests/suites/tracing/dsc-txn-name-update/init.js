import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false })],
  tracesSampleRate: 1,
  tracePropagationTargets: ['bugtrack-test-site.example'],
  release: '1.1.1',
});
