const { loggingTransport, startExpressServerAndSendPortToRunner } = require('@bugtrack-internal/node-integration-tests');
const BugTrack = require('@bugtrack/node');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  transport: loggingTransport,
});

// express must be required after BugTrack is initialized
const express = require('express');

const app = express();

app.get('/test', (_req, res) => {
  BugTrack.withScope(scope => {
    scope.setContext('traceData', {
      ...BugTrack.getTraceData(),
      metaTags: BugTrack.getTraceMetaTags(),
    });
    BugTrack.captureException(new Error('test error 2'));
  });
  res.status(200).send();
});

startExpressServerAndSendPortToRunner(app);
