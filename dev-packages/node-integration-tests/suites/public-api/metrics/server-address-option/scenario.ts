import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0.0',
  environment: 'test',
  serverName: 'mi-servidor.com',
  transport: loggingTransport,
});

async function run(): Promise<void> {
  BugTrack.metrics.count('test.counter', 1, { attributes: { endpoint: '/api/test' } });
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
