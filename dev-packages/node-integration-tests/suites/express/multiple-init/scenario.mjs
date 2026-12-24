import * as BugTrack from '@bugtrack/node';
import { loggingTransport, startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import express from 'express';

const app = express();

// Store this so we can update the client later
const initialCurrentScope = BugTrack.getCurrentScope();

BugTrack.setTag('global', 'tag');

app.get('/test/no-init', (_req, res) => {
  BugTrack.addBreadcrumb({ message: 'no init breadcrumb' });
  BugTrack.setTag('no-init', 'tag');

  res.send({});
});

app.get('/test/init', (_req, res) => {
  // Call init again, but with DSN
  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    release: '1.0',
    transport: loggingTransport,
  });
  // Set this on initial scope, to ensure it can be inherited
  initialCurrentScope.setClient(BugTrack.getClient());

  BugTrack.addBreadcrumb({ message: 'init breadcrumb' });
  BugTrack.setTag('init', 'tag');

  res.send({});
});

app.get('/test/error/:id', (req, res) => {
  const id = req.params.id;
  BugTrack.addBreadcrumb({ message: `error breadcrumb ${id}` });
  BugTrack.setTag('error', id);

  BugTrack.captureException(new Error(`This is an exception ${id}`));

  setTimeout(() => {
    // We flush to ensure we are sending exceptions in a certain order
    BugTrack.flush(1000).then(
      () => {
        // We send this so we can wait for this, to know the test is ended & server can be closed
        if (id === '3') {
          BugTrack.captureException(new Error('Final exception was captured'));
        }
        res.send({});
      },
      () => {
        res.send({});
      },
    );
  }, 1);
});

startExpressServerAndSendPortToRunner(app);
