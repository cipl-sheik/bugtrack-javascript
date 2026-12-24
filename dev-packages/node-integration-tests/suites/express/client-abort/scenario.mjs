import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import express from 'express';

const app = express();

app.get('/test/slow', async (_req, res) => {
  await BugTrack.startSpan({ name: 'slow-work', op: 'function' }, () => new Promise(resolve => setTimeout(resolve, 500)));
  res.send('ok');
});

startExpressServerAndSendPortToRunner(app);
