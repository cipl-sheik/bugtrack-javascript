import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

// We mock this here to simulate a Chrome browser extension
window.chrome = { runtime: { id: 'mock-extension-id' } };

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  skipBrowserExtensionCheck: true,
});
