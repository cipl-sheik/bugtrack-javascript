import express from 'express';
import cors from 'cors';
import * as BugTrack from '@bugtrack/node';
import { startExpressServerAndSendPortToRunner } from '@bugtrack-internal/node-integration-tests';

const app = express();

app.use(cors());

app.get('/test/express', (_req, res) => {
  BugTrack.startSpan(
    {
      name: 'custom-to-drop',
      op: 'custom',
    },
    () => {
      BugTrack.startSpan(
        {
          name: 'custom',
          op: 'custom',
        },
        () => {
          BugTrack.startSpan({ name: 'custom-grandchild', op: 'custom' }, () => {
            BugTrack.startSpan({ name: 'custom-to-drop-grand-grandchild', op: 'custom' }, () => {
              BugTrack.startSpan({ name: 'custom-grand-grand-grandchild', op: 'custom' }, () => {});
            });
          });
          BugTrack.startSpan({ name: 'custom-grandchild-2', op: 'custom' }, () => {});
        },
      );
    },
  );

  BugTrack.startSpan({ name: 'name-passes-but-op-not-span-1', op: 'ignored-op' }, () => {});
  BugTrack.startSpan(
    // bugtrack.op attribute has precedence over top op argument
    { name: 'name-passes-but-op-not-span-2', op: 'keep', attributes: { 'bugtrack.op': 'ignored-op' } },
    () => {},
  );
  res.send({ response: 'response 1' });

  setTimeout(() => {
    // flush to avoid waiting for the span buffer timeout to send spans
    // but defer it to the next tick to let the SDK finish the http.server span first.
    BugTrack.flush();
  });
});

startExpressServerAndSendPortToRunner(app);
