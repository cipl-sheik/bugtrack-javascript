import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import bodyParser from 'body-parser';
import express from 'express';

const app = express();

app.use(bodyParser.json());
app.use(bodyParser.text());
app.use(bodyParser.raw());

BugTrack.setTag('global', 'tag');

app.get('/test/isolationScope/:id', (req, res) => {
  const id = req.params.id;
  BugTrack.setTag('isolation-scope', 'tag');
  BugTrack.setTag(`isolation-scope-${id}`, id);

  BugTrack.captureException(new Error('This is an exception'));

  res.send({});
});

app.post('/test-post', function (req, res) {
  BugTrack.captureException(new Error('This is an exception'));

  res.send({ status: 'ok', body: req.body });
});

startExpressServerAndSendPortToRunner(app);
