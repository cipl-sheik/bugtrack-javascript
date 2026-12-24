const BugTrack = require('@bugtrack/node');
const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  includeLocalVariables: true,
  transport: loggingTransport,
});
