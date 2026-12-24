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
  tracesSampler: ctx => {
    if (ctx.attributes && ctx.attributes['bugtrack.origin'] === 'auto.pageload.browser') {
      return 1;
    }
    return ctx.inheritOrSampleWith(0);
  },
  debug: true,
});
