import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  attachStacktrace: false,
});

BugTrack.captureMessage('no_user');

BugTrack.setUser({
  id: 'foo',
  ip_address: 'bar',
  other_key: 'baz',
});

BugTrack.captureMessage('user');

BugTrack.setUser(null);

BugTrack.captureMessage('unset_user');
