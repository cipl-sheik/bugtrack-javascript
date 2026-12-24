import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

BugTrack.startSpan({ name: 'GET' }, root => {
  BugTrack.startSpan({ name: 'early child' }, () => {});
  root.updateName('GET /users/:id');
  BugTrack.startSpan({ name: 'late child' }, () => {});
});
