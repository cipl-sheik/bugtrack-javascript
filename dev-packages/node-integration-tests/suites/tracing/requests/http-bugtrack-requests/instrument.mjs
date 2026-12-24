import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@localhost/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});
