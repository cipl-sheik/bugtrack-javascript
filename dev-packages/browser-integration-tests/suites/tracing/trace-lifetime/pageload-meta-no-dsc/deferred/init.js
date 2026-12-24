import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: window._testTraceLifecycle,
  dsn: 'https://public@o42.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracePropagationTargets: ['http://bugtrack-test-site.example'],
  tracesSampleRate: 0.5,
  release: '1.0.0',
  environment: 'staging',
});
