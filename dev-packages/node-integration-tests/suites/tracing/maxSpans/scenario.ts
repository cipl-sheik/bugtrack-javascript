import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

BugTrack.startSpan({ name: 'parent' }, () => {
  for (let i = 0; i < 5000; i++) {
    BugTrack.startInactiveSpan({ name: `child ${i}` }).end();
  }
});
