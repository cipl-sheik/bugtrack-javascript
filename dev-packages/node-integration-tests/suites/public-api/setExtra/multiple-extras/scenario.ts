import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

BugTrack.setExtra('extra_1', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

BugTrack.setExtra('extra_2', false);

BugTrack.captureMessage('multiple_extras');
