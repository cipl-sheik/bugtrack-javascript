const BugTrack = require('@bugtrack/node');
const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  tracesSampleRate: 1.0,
  // Each request captures the same error, which Dedupe would drop after the first request.
  integrations: integrations => integrations.filter(integration => integration.name !== 'Dedupe'),
});
