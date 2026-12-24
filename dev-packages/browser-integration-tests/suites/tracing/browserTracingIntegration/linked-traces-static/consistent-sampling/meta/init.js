import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      consistentTraceSampling: true,
    }),
  ],
  tracePropagationTargets: ['bugtrack-test-external.io'],
  // only take into account sampling from meta tag; otherwise sample negatively
  tracesSampleRate: 0,
  debug: true,
});
