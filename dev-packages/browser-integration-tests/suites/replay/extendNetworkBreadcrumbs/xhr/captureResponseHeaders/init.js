import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window.Replay = BugTrack.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,

  networkDetailAllowUrls: ['http://bugtrack-test.io/foo'],
  networkResponseHeaders: ['X-Test-Header'],
});

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  // We ensure to sample for errors, so by default nothing is sent
  replaysSessionSampleRate: 0.0,
  replaysOnErrorSampleRate: 1.0,

  integrations: [window.Replay],
});
