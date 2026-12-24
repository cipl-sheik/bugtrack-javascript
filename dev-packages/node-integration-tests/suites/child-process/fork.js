const BugTrack = require('@bugtrack/node');
const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');
const path = require('path');
const { fork } = require('child_process');

BugTrack.init({
  debug: true,
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

fork(path.join(__dirname, 'child.mjs')).on('exit', () => {
  // Wait until all `exit` listeners ran, so that the SDK has added its breadcrumb.
  setImmediate(() => {
    throw new Error('Exiting main process');
  });
});
