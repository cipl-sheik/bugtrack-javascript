const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');
const BugTrack = require('@bugtrack/node');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  enabled: false,
});

// express must be required after BugTrack is initialized
const express = require('express');
const { startExpressServerAndSendPortToRunner } = require('@bugtrack-internal/node-integration-tests');

const app = express();

app.get('/test', (_req, res) => {
  res.send({
    response: `
    <html>
      <head>
        ${BugTrack.getTraceMetaTags()}
      </head>
      <body>
        Hi :)
      </body>
    </html>
    `,
  });
});

startExpressServerAndSendPortToRunner(app);
