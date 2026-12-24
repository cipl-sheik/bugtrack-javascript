import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracePropagationTargets: [/\/v0/, 'v1'],
  tracesSampleRate: 1,
  transport: loggingTransport,
});

BugTrack.startSpan({ name: 'test span' }, () => {
  BugTrack.startSpan({ name: 'test inner span' }, () => {
    BugTrack.captureException(new Error('foo'));
  });
});
