import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  transport: loggingTransport,
  beforeSend() {
    throw new Error('beforeSend failed');
  },
});

BugTrack.captureException(new Error('this should get dropped because beforeSend throws'));
