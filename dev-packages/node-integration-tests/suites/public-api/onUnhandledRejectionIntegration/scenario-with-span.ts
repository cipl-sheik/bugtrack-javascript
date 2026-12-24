import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1,
  transport: loggingTransport,
});

// eslint-disable-next-line @typescript-eslint/no-floating-promises
BugTrack.startSpan({ name: 'test-span' }, async () => {
  throw new Error('test error');
});
