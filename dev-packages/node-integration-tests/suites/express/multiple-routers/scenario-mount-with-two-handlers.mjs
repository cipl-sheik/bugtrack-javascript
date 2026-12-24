import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import express from 'express';

const app = express();

const users = express.Router();

users.get('/users/:userId', (_req, res) => {
  BugTrack.captureMessage('Custom Message');
  return res.send('Success');
});

const api = express.Router();

api.use('/v1', users, (_req, res) => {
  res.status(404).send('Not found');
});

app.use('/api', api);

startExpressServerAndSendPortToRunner(app);
