import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.nativeNodeFetchIntegration({
      requestHook: (span, req) => {
        span.setAttribute('bugtrack.request.hook', req.path);
      },
      responseHook: (span, { response, request }) => {
        span.setAttribute('bugtrack.response.hook.path', request.path);
        span.setAttribute('bugtrack.response.hook.status_code', response.statusCode);
      },
    }),
  ],
});
