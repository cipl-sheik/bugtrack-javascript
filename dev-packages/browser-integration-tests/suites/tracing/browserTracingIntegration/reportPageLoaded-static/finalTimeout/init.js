import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window._testBaseTimestamp = performance.timeOrigin / 1000;
window._testInitTimestamp = (performance.timeOrigin + performance.now()) / 1000;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration({ enableReportPageLoaded: true, finalTimeout: 3000 })],
  tracesSampleRate: 1,
  debug: true,
});

// not calling BugTrack.reportPageLoaded() on purpose!
