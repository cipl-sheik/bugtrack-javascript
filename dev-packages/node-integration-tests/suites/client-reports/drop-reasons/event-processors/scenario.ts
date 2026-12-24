import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

// eslint-disable-next-line @typescript-eslint/no-floating-promises
(async () => {
  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    transport: loggingTransport,
  });

  BugTrack.addEventProcessor(event => {
    return !event.type ? null : event;
  });

  BugTrack.captureException(new Error('this should get dropped by the event processor'));

  await BugTrack.flush();

  BugTrack.captureException(new Error('this should get dropped by the event processor'));
  BugTrack.captureException(new Error('this should get dropped by the event processor'));
})();
