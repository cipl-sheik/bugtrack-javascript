import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import cors from 'cors';
import express from 'express';

const app = express();

app.use(cors());

app.get('/test-normalized-request', (_req, res) => {
  res.send('Success');
});

startExpressServerAndSendPortToRunner(app);
