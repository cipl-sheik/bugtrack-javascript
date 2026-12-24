import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      consistentTraceSampling: true,
      enableInp: false,
    }),
  ],
  tracePropagationTargets: ['bugtrack-test-external.io'],
  tracesSampler: ctx => {
    if (ctx.attributes && ctx.attributes['bugtrack.origin'] === 'auto.pageload.browser') {
      return 1;
    }
    if (ctx.name === 'custom root span 1') {
      return 0;
    }
    if (ctx.name === 'custom root span 2') {
      return 1;
    }
    return ctx.inheritOrSampleWith(0);
  },
  debug: true,
});
