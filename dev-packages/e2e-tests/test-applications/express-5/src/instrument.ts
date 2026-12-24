import * as BugTrack from '@bugtrack/node';

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.E2E_TEST_DSN,
  includeLocalVariables: true,
  debug: !!process.env.DEBUG,
  tunnel: `http://localhost:3031/`, // proxy server
  tracesSampleRate: 1,
  integrations: [BugTrack.nodeRuntimeMetricsIntegration({ collectionIntervalMs: 1_000 })],
});
