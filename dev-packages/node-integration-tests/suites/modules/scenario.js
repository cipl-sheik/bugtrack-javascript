const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');
const BugTrack = require('@bugtrack/node');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

require('express');

BugTrack.captureException(new Error('error_1'));
