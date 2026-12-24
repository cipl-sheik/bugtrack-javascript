import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1,
  transport: loggingTransport,
});

BugTrack.startSpan({ name: 'some_transaction' }, () => {
  BugTrack.setMeasurement('metric.foo', 42, 'ms');
  BugTrack.setMeasurement('metric.bar', 1337, 'nanoseconds');
  BugTrack.setMeasurement('metric.baz', 99, 's');
  BugTrack.setMeasurement('metric.baz', 1, '');
});
