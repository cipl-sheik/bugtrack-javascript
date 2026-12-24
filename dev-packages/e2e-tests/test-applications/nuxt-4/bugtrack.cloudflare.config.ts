import { defineCloudflareOptions } from '@bugtrack/cloudflare';

// On Cloudflare, the BugTrack Nuxt module wraps the Worker with `withBugTrack` and these options. Node, Bun and Deno use
// `bugtrack.server.config.ts`.
export default defineCloudflareOptions({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  enableLogs: true,
  tunnel: 'http://localhost:3031/', // proxy server
  // Several tests trigger the same server error one after another, which Dedupe would drop.
  integrations: integrations => integrations.filter(integration => integration.name !== 'Dedupe'),
});
