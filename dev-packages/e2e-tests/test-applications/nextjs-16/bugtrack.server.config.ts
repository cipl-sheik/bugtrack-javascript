import * as BugTrack from '@bugtrack/nextjs';
import { Log } from '@bugtrack/nextjs';

BugTrack.init({
  traceLifecycle: process.env.NEXT_PUBLIC_E2E_TEST_TRACE_LIFECYCLE === 'static' ? 'static' : undefined,
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.NEXT_PUBLIC_E2E_TEST_DSN,
  tunnel: `http://localhost:3031/`, // proxy server
  tracesSampleRate: 1.0,
  _flushInterval: 100,
  tracePropagationTargets: ['http://localhost:3030/propagation/test-outgoing-fetch/check'],
  integrations: [BugTrack.nodeRuntimeMetricsIntegration({ collectionIntervalMs: 1_000 })],
  // Verify Log type is available
  beforeSendLog(log: Log) {
    return log;
  },
});
