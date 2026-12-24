import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracesSampleRate: 1,
  debug: true,
});

document.getElementById('btn1').addEventListener('click', () => {
  window.history.pushState({}, '', '/sub-page');

  // then trigger redirect inside of this navigation, which should be detected as a redirect
  // because the last navigation was less than 1.5s ago
  setTimeout(() => {
    window.history.pushState({}, '', '/sub-page-redirect');
  }, 750);
});
