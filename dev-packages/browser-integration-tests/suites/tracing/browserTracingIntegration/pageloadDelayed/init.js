import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window._testBaseTimestamp = performance.timeOrigin / 1000;

setTimeout(() => {
  window._testTimeoutTimestamp = (performance.timeOrigin + performance.now()) / 1000;
  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    integrations: [BugTrack.browserTracingIntegration()],
    tracesSampleRate: 1,
  });
}, 250);
