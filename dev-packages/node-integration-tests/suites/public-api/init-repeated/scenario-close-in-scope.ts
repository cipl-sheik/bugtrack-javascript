import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

async function run(): Promise<void> {
  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    release: '1.0',
    transport: loggingTransport,
  });

  // The root scope still holds the closed client after this.
  await BugTrack.withIsolationScope(() => BugTrack.close());

  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    release: '2.0',
    transport: loggingTransport,
  });

  BugTrack.captureMessage('after close in a child scope and init');
}

run();
