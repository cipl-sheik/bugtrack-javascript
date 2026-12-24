import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

function captureError(): void {
  BugTrack.captureException(new Error('duplicate error'));
}

function captureMessage(): void {
  BugTrack.captureMessage('duplicate message');
}

// One call site for all captures, so that equal events also have equal stack traces.
for (const capture of [captureError, captureError, captureMessage, captureMessage, captureError]) {
  capture();
}
