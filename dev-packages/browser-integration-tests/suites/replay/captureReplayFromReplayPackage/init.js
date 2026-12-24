import * as BugTrack from '@bugtrack/browser';
import { replayIntegration } from '@bugtrack/replay';

window.BugTrack = BugTrack;
window.Replay = replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,
});

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  sampleRate: 0,
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,

  integrations: [window.Replay],
});
