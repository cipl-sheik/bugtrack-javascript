import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

// eslint-disable-next-line @typescript-eslint/no-floating-promises
(async () => {
  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    transport: loggingTransport,
    beforeSend() {
      return null;
    },
  });

  // `contextLinesIntegration` processes events with stack frames asynchronously,
  // so the drop is only recorded after `close()` has started.
  BugTrack.captureException(new Error('this should get dropped by beforeSend'));

  await BugTrack.close();
})();
