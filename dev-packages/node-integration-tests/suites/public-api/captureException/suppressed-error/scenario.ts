import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

function createResource() {
  return {
    [Symbol.dispose]() {
      throw new Error('error from dispose');
    },
  };
}

function run(): void {
  using _resource = createResource();
  throw new Error('original error');
}

try {
  run();
} catch (error) {
  BugTrack.captureException(error);
}
