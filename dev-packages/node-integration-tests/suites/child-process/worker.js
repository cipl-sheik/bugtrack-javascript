const BugTrack = require('@bugtrack/node');
const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');
const path = require('path');
const { Worker } = require('worker_threads');

BugTrack.init({
  debug: true,
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

new Worker(path.join(__dirname, 'child.js'));

setTimeout(() => {
  process.exit();
}, 3000);
