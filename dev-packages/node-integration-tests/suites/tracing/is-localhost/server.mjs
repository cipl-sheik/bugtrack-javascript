import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import * as BugTrack from '@bugtrack/node';
import express from 'express';

const app = express();

app.get('/test', (_req, res) => {
  BugTrack.startSpan({ name: 'child-span' }, () => {
    // noop
  });
  res.send({ response: 'ok' });
});

startExpressServerAndSendPortToRunner(app);
