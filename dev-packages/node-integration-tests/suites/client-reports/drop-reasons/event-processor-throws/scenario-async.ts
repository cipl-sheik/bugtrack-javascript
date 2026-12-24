import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  transport: loggingTransport,
});

BugTrack.addEventProcessor(async () => {
  throw new Error('async event processor failed');
});

BugTrack.captureException(new Error('this should get dropped because the async event processor rejects'));
