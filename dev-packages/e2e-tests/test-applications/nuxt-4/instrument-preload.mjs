// Simulates a v10-style `node --import` preload that fully initializes the SDK
// before the config bundled into the server build runs its own `BugTrack.init`.
import * as BugTrack from '@bugtrack/nuxt';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  tunnel: 'http://localhost:3031/',
});
