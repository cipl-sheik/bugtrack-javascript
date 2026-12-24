import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  // No dsn, means  client is disabled
  // dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

// We add http integration to ensure request isolation etc. works
const initialClient = BugTrack.getClient();
initialClient?.addIntegration(BugTrack.httpIntegration());
