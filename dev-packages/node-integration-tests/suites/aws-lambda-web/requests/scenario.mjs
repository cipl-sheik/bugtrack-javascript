import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import express from 'express';

const app = express();
let releaseFirst;
const secondRequestStarted = new Promise(resolve => {
  releaseFirst = resolve;
});

app.get('/:request', async (req, res) => {
  if (req.params.request === 'first') {
    process.stdout.write('FIRST_STARTED\n');
    await secondRequestStarted;
  } else {
    releaseFirst();
  }

  BugTrack.captureException(new Error(req.params.request));
  BugTrack.logger.info('Request handled');
  BugTrack.metrics.count('request_count', 1);
  res.send({ ok: true });
  setImmediate(() => {
    void BugTrack.flush();
  });
});

startExpressServerAndSendPortToRunner(app);
