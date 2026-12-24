import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window._testBaseTimestamp = performance.timeOrigin / 1000;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration({ enableReportPageLoaded: true, instrumentNavigation: false })],
  tracesSampleRate: 1,
  debug: true,
});

setTimeout(() => {
  BugTrack.startBrowserTracingNavigationSpan(BugTrack.getClient(), { name: 'custom_navigation' });
}, 1000);

setTimeout(() => {
  BugTrack.reportPageLoaded();
}, 2500);
