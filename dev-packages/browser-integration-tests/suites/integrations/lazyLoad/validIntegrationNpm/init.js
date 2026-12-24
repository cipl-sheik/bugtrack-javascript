import * as BugTrack from '@bugtrack/browser';

// So we can use this in subject.js
// We specifically DO NOT set this on window.BugTrack as we want to test a non-CDN bundle environment,
// where window.BugTrack is usually not available
window._testBugTrack = { ...BugTrack };

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});
