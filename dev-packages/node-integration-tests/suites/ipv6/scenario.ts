import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@[2001:db8::1]/1337',
  defaultIntegrations: false,
  sendClientReports: false,
  release: '1.0',
  transport: loggingTransport,
});

BugTrack.captureException(new Error(BugTrack.getClient()?.getDsn()?.host));
