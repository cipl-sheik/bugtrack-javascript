import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@example.com/1',
  tracesSampleRate: process.env.NO_TRACING ? undefined : 1,
  transport: loggingTransport,
});
