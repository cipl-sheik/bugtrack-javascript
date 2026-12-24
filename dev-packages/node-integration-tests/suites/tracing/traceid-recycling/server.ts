import * as BugTrack from '@bugtrack/node';
import { loggingTransport, startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  // Each request captures the same error, which Dedupe would drop after the first request.
  integrations: integrations => integrations.filter(integration => integration.name !== 'Dedupe'),
});

import express from 'express';

const app = express();

app.get('/test', (_req, res) => {
  BugTrack.captureException(new Error('test error'));
  const traceId = BugTrack.getCurrentScope().getPropagationContext().traceId;
  res.json({ traceId });
});

startExpressServerAndSendPortToRunner(app);
