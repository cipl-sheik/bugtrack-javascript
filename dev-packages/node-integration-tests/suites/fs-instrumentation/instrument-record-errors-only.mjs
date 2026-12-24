import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  tracesSampleRate: 1,
  integrations: [
    // Only record error messages - file paths must NOT be recorded
    BugTrack.fsIntegration({
      recordErrorMessagesAsSpanAttributes: true,
    }),
  ],
});
