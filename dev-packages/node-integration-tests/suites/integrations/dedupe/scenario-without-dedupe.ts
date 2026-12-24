import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  integrations: integrations => integrations.filter(integration => integration.name !== 'Dedupe'),
});

for (let i = 0; i < 2; i++) {
  BugTrack.captureException(new Error('duplicate error'));
}
