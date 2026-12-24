import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import cors from 'cors';
import express from 'express';

const app = express();

app.use(cors());

app.use((req, _res, next) => {
  // We simulate this, which would in other cases be done by some middleware
  req.user = {
    id: '1',
    email: 'test@bugtrack.io',
  };

  next();
});

app.get('/test1', (_req, _res) => {
  throw new Error('error_1');
});

app.use((_req, _res, next) => {
  BugTrack.setUser({
    id: '2',
    email: 'test2@bugtrack.io',
  });

  next();
});

app.get('/test2', (_req, _res) => {
  throw new Error('error_2');
});

startExpressServerAndSendPortToRunner(app);
