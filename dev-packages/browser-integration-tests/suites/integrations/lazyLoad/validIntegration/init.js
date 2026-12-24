import * as BugTrack from '@bugtrack/browser';

window.BugTrack = {
  ...BugTrack,
  // Ensure this is _not_ set
  httpClientIntegration: undefined,
};

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});
