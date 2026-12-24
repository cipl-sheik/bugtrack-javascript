import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,

  integrations: [
    BugTrack.httpIntegration({
      ignoreIncomingRequests: () => {
        throw new Error('ignoreIncomingRequests error');
      },
      onSpanCreated: () => {
        throw new Error('onSpanCreated error');
      },
      onSpanEnd: () => {
        throw new Error('onSpanEnd error');
      },
    }),
  ],
});
