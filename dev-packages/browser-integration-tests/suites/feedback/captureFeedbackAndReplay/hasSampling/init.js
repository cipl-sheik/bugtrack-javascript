import * as BugTrack from '@bugtrack/browser';
// Import this separately so that generatePlugin can handle it for CDN scenarios
import { feedbackIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: 1.0,
  integrations: [
    BugTrack.replayIntegration({
      flushMinDelay: 200,
      flushMaxDelay: 200,
      minReplayDuration: 0,
    }),
    feedbackIntegration(),
  ],
});
