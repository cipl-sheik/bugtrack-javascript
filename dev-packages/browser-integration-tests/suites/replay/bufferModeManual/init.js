import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window.Replay = BugTrack.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,
});

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  replaysSessionSampleRate: 0.0,
  replaysOnErrorSampleRate: 0.0,

  integrations: [window.Replay],
});

// Replay links an error only after the response arrives, so tests wait for this instead of the request.
window._sentEvents = 0;
BugTrack.getClient().on('afterSendEvent', () => {
  window._sentEvents++;
});
