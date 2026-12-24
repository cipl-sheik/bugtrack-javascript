import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import bodyParser from 'body-parser';
import cors from 'cors';
import express from 'express';

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.text());
app.use(bodyParser.raw());

app.get('/test/:id/span-updateName', (_req, res) => {
  const span = BugTrack.getActiveSpan();
  const rootSpan = BugTrack.getRootSpan(span);
  rootSpan.updateName('new-name');
  res.send({ response: 'response 1' });
});

app.get('/test/:id/updateSpanName', (_req, res) => {
  const span = BugTrack.getActiveSpan();
  const rootSpan = BugTrack.getRootSpan(span);
  BugTrack.updateSpanName(rootSpan, 'new-name');
  res.send({ response: 'response 3' });
});

app.get('/test/:id/updateSpanNameAndSource', (_req, res) => {
  const span = BugTrack.getActiveSpan();
  const rootSpan = BugTrack.getRootSpan(span);
  BugTrack.updateSpanName(rootSpan, 'new-name');
  rootSpan.setAttribute('bugtrack.segment.name.source', 'component');
  res.send({ response: 'response 4' });
});

startExpressServerAndSendPortToRunner(app);
