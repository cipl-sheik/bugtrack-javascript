import { BUGTRACK_SEGMENT_NAME_SOURCE } from '@bugtrack/conventions/attributes';
import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  attachStacktrace: false,
});

// eslint-disable-next-line @typescript-eslint/no-floating-promises
BugTrack.startSpan({ name: 'initial-name', attributes: { [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url' } }, async span => {
  BugTrack.captureMessage('message-1');

  span.updateName('updated-name-1');
  span.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, 'route');

  BugTrack.captureMessage('message-2');

  span.updateName('updated-name-2');
  span.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, 'custom');

  BugTrack.captureMessage('message-3');

  span.end();
});
