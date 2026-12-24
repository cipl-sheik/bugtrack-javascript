import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0.0',
  environment: 'test',
  transport: loggingTransport,
  integrations: [
    BugTrack.nodeRuntimeMetricsIntegration({
      collectionIntervalMs: 1000,
    }),
  ],
});

async function run(): Promise<void> {
  // Wait long enough for the collection interval to fire at least once.
  await new Promise<void>(resolve => setTimeout(resolve, 1100));
  await BugTrack.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
