import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

function captureError(message: string): void {
  BugTrack.captureException(new Error(message, { cause: new Error('shared cause') }));
}

for (const message of ['first error', 'second error', 'second error']) {
  captureError(message);
}

const causeWithoutFrames = new Error('cause without frames');
causeWithoutFrames.stack = undefined;

BugTrack.captureException(new Error('same message', { cause: causeWithoutFrames }));
BugTrack.captureException(new Error('same message', { cause: causeWithoutFrames }));
