import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      linkPreviousTrace: 'session-storage',
      consistentTraceSampling: true,
    }),
  ],
  tracePropagationTargets: ['bugtrack-test-external.io'],
  tracesSampler: ({ inheritOrSampleWith }) => {
    return inheritOrSampleWith(0);
  },
  debug: true,
});
