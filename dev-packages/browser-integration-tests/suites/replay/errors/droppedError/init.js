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
  replaysOnErrorSampleRate: 1.0,
  beforeSend(_) {
    return null;
  },
  integrations: [window.Replay],
});
