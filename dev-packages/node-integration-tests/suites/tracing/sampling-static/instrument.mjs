import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampler: ({ inheritOrSampleWith, name }) => {
    if (name === 'GET /health') {
      return inheritOrSampleWith(0);
    }
    return inheritOrSampleWith(1);
  },
  transport: loggingTransport,
  clientReportFlushInterval: 1_000,
});
