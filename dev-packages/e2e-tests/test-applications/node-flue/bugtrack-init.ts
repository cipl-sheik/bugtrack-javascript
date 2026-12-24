import { instrument } from '@flue/runtime';
import * as BugTrack from '@bugtrack/node';

// Imported for its side effects as the first line of `src/app.ts`, which is how a Flue app sets
// BugTrack up: there is no framework-owned instrumentation hook to auto-discover.
BugTrack.init({
  environment: 'qa',
  dsn: process.env.E2E_TEST_DSN,
  tunnel: 'http://localhost:3031/', // proxy server
  tracesSampleRate: 1.0,
});

instrument(BugTrack.createFlueInstrumentation());
