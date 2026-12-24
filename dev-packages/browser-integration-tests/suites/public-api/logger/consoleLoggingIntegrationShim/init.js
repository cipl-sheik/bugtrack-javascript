import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

// consoleLoggingIntegration should not actually work, but still not error out
BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.consoleLoggingIntegration()],
});
