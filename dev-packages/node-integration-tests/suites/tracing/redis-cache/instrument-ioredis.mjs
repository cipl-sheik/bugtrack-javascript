import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  traceLifecycle: process.env.STREAMED === 'true' ? 'stream' : 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [BugTrack.redisIntegration({ cachePrefixes: ['ioredis-cache:'] })],
});
