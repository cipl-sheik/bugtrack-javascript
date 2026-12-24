import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

BugTrack.setContext('context_1', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

BugTrack.setContext('context_2', {
  1: 'foo',
  bar: false,
});

BugTrack.setContext('context_3', null);

BugTrack.captureMessage('multiple_contexts');
