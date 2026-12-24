import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  debug: true,
  // With tracing off, `expressIntegration()` is not a default integration, so opt in explicitly to
  // get automatic error capture.
  integrations: [BugTrack.expressIntegration()],
});
