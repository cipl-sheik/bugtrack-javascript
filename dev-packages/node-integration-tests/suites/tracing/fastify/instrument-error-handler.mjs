import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.fastifyIntegration({
      shouldHandleError: (_error, request, _reply) => {
        if (request.routeOptions?.url?.includes('/test-error-not-captured')) {
          // Errors from this path will not be captured by BugTrack
          return false;
        }

        return true;
      },
    }),
  ],
});
