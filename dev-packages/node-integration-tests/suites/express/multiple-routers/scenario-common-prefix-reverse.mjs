import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import cors from 'cors';
import express from 'express';

const app = express();

app.use(cors());

const APIv1 = express.Router();

APIv1.get('/user/:userId', function (_req, res) {
  BugTrack.captureMessage('Custom Message');
  res.send('Success');
});

const root = express.Router();

app.use('/api/v1', APIv1);
app.use('/api', root);

startExpressServerAndSendPortToRunner(app);
