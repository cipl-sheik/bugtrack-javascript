import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

// Replay should not actually work, but still not error out
window.Replay = new BugTrack.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,
});

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,
  integrations: [window.Replay],
});

// Ensure none of these break
window.Replay.start();
window.Replay.stop();
window.Replay.flush();
