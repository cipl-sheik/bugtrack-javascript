import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import express from 'express';

BugTrack.captureException(new Error('Startup error'));
// Event processing is async; make sure the error has updated the process session before the first request.
await BugTrack.flush();

const app = express();

app.get('/test/success', (_req, res) => {
  res.send('Success!');
});

app.get('/test/error_handled', (_req, res) => {
  BugTrack.captureException(new Error('Request error'));
  res.send('Handled!');
});

startExpressServerAndSendPortToRunner(app);
