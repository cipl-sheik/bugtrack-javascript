import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import express from 'express';

const app = express();

BugTrack.setTag('global', 'tag');

app.get('/test/express/:id', req => {
  throw new Error(`test_error with id ${req.params.id}`);
});

app.get('/test/withScope', () => {
  BugTrack.withScope(scope => {
    scope.setTag('local', 'tag');
    throw new Error('test_error');
  });
});

app.get('/test/isolationScope', () => {
  BugTrack.getIsolationScope().setTag('isolation-scope', 'tag');
  throw new Error('isolation_test_error');
});

app.get('/test/withIsolationScope', () => {
  BugTrack.withIsolationScope(iScope => {
    iScope.setTag('with-isolation-scope', 'tag');
    throw new Error('with_isolation_scope_test_error');
  });
});

startExpressServerAndSendPortToRunner(app);
