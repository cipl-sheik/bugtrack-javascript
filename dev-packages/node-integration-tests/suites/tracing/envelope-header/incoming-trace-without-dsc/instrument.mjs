import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@o123.ingest.bugtrack.io/1337',
  release: '1.0',
  environment: 'prod',
  tracesSampleRate: Number(process.env.TRACES_SAMPLE_RATE),
  traceLifecycle: process.env.TRACE_LIFECYCLE === 'static' ? 'static' : 'stream',
  transport: loggingTransport,
});
