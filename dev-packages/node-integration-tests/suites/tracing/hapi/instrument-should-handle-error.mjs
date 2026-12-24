import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    // Drop the "Dropped error" — the default predicate would capture it (it's a 5xx). This custom
    // predicate must win over the default one installed by the earlier `setupHapiErrorHandler` call.
    BugTrack.hapiIntegration({
      shouldHandleError: error => error?.message !== 'Dropped error',
    }),
  ],
});
