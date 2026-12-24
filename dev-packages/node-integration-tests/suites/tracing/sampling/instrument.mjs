import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampler: ({ inheritOrSampleWith, attributes }) => {
    // The span name is low cardinality with span streaming, so match on `url.path` instead.
    if (attributes?.['url.path'] === '/health') {
      return inheritOrSampleWith(0);
    }
    return inheritOrSampleWith(1);
  },
  transport: loggingTransport,
  clientReportFlushInterval: 1_000,
});
