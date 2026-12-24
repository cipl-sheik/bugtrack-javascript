import * as BugTrack from '@bugtrack/node';

// `firebaseIntegration()` is the channel-based (orchestrion diagnostics-channel) integration by
// default. This file is imported before `app.ts` imports `firebase/firestore/lite`, so the
// channel-injection hooks are installed before firestore loads.
BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [BugTrack.firebaseIntegration()],
  defaultIntegrations: false,
  tunnel: `http://localhost:3031/`, // proxy server
});
