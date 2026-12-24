import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  // We want to ignore redirects for this test
  integrations: [BugTrack.browserTracingIntegration({ detectRedirects: false })],
  tracesSampler: ctx => {
    if (ctx.attributes['bugtrack.origin'] === 'auto.pageload.browser') {
      return 0;
    }
    return 1;
  },
});
