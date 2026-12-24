import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  attachStacktrace: false,
});

BugTrack.setUser({ id: 'qux' });
BugTrack.captureMessage('root_before');

BugTrack.withScope(scope => {
  scope.setTag('foo', false);
  BugTrack.captureMessage('outer_before');

  BugTrack.withScope(scope => {
    scope.setTag('bar', 10);
    scope.setUser(null);
    BugTrack.captureMessage('inner');
  });

  scope.setUser({ id: 'baz' });
  BugTrack.captureMessage('outer_after');
});

BugTrack.captureMessage('root_after');
