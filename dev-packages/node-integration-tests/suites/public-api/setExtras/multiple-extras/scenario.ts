import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

BugTrack.setExtras({
  extra_1: [1, ['foo'], 'bar'],
  extra_2: 'baz',
  extra_3: Math.PI,
  extra_4: {
    qux: {
      quux: false,
    },
  },
});

BugTrack.captureMessage('multiple_extras');
