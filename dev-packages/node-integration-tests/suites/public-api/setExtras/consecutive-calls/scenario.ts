import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

BugTrack.setExtras({ extra: [] });
BugTrack.setExtras({ null: 0 });
BugTrack.setExtras({
  obj: {
    foo: ['bar', 'baz', 1],
  },
});
BugTrack.setExtras({ [Infinity]: 2 });

BugTrack.captureMessage('consecutive_calls');
