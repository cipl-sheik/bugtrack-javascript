import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import cors from 'cors';
import express from 'express';

const app = express();

app.use(cors());

app.get('/test', (_req, res) => {
  res.send({ response: 'ok' });
});

startExpressServerAndSendPortToRunner(app);
