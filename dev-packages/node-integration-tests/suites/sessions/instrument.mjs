import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

// `@bugtrack/deno` has the same options in `denoHttpIntegration`.
const httpIntegration = BugTrack.httpIntegration ?? BugTrack.denoHttpIntegration;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  integrations: [
    httpIntegration({
      // Flush after 2 seconds (to avoid waiting for the default 60s)
      sessionFlushingDelayMS: 2_000,
    }),
    // Tracing is off, so `expressIntegration()` is not a default integration; opt in explicitly so
    // unhandled route errors are captured and their request sessions are marked as crashed.
    BugTrack.expressIntegration(),
  ],
});
