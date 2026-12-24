import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  transport: loggingTransport,
  tracesSampler: () => {
    throw new Error('tracesSampler failed');
  },
});

BugTrack.startSpan({ name: 'this should not be sampled because tracesSampler throws' }, () => {
  // no-op
});
