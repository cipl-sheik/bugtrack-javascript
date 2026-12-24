import { fetchIntegration } from '@bugtrack/deno';
import * as BugTrack from '@bugtrack/nuxt';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0, //  Capture 100% of the transactions
  enableLogs: true,
  tunnel: 'http://localhost:3031/', // proxy server
  // Several tests trigger the same server error one after another, which Dedupe would drop.
  integrations: integrations => [
    ...integrations.filter(integration => integration.name !== 'Dedupe'),
    // The `fetch` of Deno is not undici, so the Node SDK does not see outgoing requests.
    fetchIntegration(),
  ],
});
