import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  dataCollection: {
    httpHeaders: {
      request: { deny: ['x-tenant-id'] },
      response: { deny: ['content-length'] },
    },
  },
  integrations: [
    BugTrack.nativeNodeFetchIntegration({
      headersToSpanAttributes: {
        requestHeaders: ['x-test-header', 'authorization', 'x-tenant-id'],
        responseHeaders: ['x-powered-by', 'content-length'],
      },
    }),
  ],
});
