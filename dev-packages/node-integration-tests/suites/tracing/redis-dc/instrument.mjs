import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [BugTrack.redisIntegration({ cachePrefixes: ['dc-cache:'] })],
  ignoreSpans: process.env.IGNORE_CACHE_GET === 'true' ? [{ op: 'cache.get' }] : undefined,
  // so the `ignored` span outcomes flush while the scenario is still running
  clientReportFlushInterval: 1_000,
});
