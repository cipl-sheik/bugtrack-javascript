import * as BugTrack from '@bugtrack/react-router';

BugTrack.init({
  dsn: 'http://public@localhost:3031/1337',
  // A second DSN makes the server serve more than one tunnel path.
  integrations: [BugTrack.serveTunnelIntegration({ allowedDsns: ['http://other@localhost:3031/1338'] })],
  tracesSampleRate: 1,
});
