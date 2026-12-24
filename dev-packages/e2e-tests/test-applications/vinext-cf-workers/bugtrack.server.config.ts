import * as BugTrack from '@bugtrack/nextjs';

// The server config of a Next.js app. vinext runs it in the Worker too, where this `init` creates no client, because
// `withBugTrack` from `@bugtrack/nextjs/cloudflare` (added by the Vite plugin) already handles the request. The tests
// check that no event carries this environment.
BugTrack.init({
  dsn: process.env.E2E_TEST_DSN,
  environment: 'init-must-not-run',
  tracesSampleRate: 1.0,
});
