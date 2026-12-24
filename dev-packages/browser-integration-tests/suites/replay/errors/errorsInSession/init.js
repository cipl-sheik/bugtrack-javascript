import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window.Replay = BugTrack.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,
});

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 0.0,
  beforeSend(event, hint) {
    if (hint.originalException.message.includes('[drop]')) {
      return null;
    }
    return event;
  },
  integrations: [window.Replay],
});
