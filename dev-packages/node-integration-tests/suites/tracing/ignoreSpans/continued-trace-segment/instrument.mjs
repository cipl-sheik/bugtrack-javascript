import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 0,
  transport: loggingTransport,
  ignoreSpans: [{ op: 'http.server' }],
  tracePropagationTargets: [process.env.SERVER_URL],
});
