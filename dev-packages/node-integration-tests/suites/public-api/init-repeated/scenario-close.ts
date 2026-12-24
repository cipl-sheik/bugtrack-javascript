import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

async function run(): Promise<void> {
  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    release: '1.0',
    transport: loggingTransport,
  });

  await BugTrack.close();

  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    release: '2.0',
    transport: loggingTransport,
  });

  BugTrack.captureMessage('after close and init');
}

run();
