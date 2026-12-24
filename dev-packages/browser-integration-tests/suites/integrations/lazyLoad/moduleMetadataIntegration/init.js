import * as BugTrack from '@bugtrack/browser';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});

window.BugTrack = {
  ...BugTrack,
  // Ensure this is _not_ set
  moduleMetadataIntegration: undefined,
};
