import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window.Replay = BugTrack.replayIntegration({
  flushMinDelay: 200,
  flushMaxDelay: 200,
  minReplayDuration: 0,
  useCompression: false,
});

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration(), window.Replay],
  tracePropagationTargets: [/.*/],
  environment: 'production',
  tracesSampleRate: 1,
  // Needs manual start!
  replaysSessionSampleRate: 0.0,
  replaysOnErrorSampleRate: 0.0,
});
