import { defineCloudflareOptions } from '@bugtrack/cloudflare';

// The BugTrack Vite plugin picks this file up by convention, next to the worker entry named in
// wrangler's `main`, and hands its default export to `withBugTrack`.
export default defineCloudflareOptions((env: Env) => ({
  dsn: env.E2E_TEST_DSN,
  environment: 'qa',
  tunnel: 'http://localhost:3031/',
  tracesSampleRate: 1.0,
}));
