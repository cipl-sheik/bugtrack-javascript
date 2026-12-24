import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import express from 'express';

const app = express();

BugTrack.setAttribute('global', 'attribute');

app.get('/test/isolationScope', (_req, res) => {
  BugTrack.setAttribute('isolation-scope', 'attribute');
  BugTrack.setUser({ id: 'user-1' });

  res.send({});
});

startExpressServerAndSendPortToRunner(app);
