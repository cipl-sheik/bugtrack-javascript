import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

const x = 'first';
const y = 'second';

BugTrack.captureMessage(BugTrack.parameterize`This is a log statement with ${x} and ${y} params`);
