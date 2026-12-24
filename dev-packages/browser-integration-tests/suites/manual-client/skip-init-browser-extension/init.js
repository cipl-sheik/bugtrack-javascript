import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

// We mock this here to simulate a Firefox/Safari browser extension
window.browser = { runtime: { id: 'mock-extension-id' } };

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});
