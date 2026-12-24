import * as BugTrack from '@bugtrack/nextjs';

// Tracing is on and nothing sends logs, so the setup hint for coding agents is about logs.
BugTrack.init({
  dsn: process.env.E2E_TEST_DSN,
  tracesSampleRate: 1,
});
