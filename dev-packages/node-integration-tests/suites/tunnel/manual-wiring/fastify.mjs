import * as BugTrack from '@bugtrack/node';
import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import Fastify from 'fastify';

BugTrack.init({ dsn: process.env.BUGTRACK_DSN });

const app = Fastify();

app.addHook('onRequest', async (request, reply) => {
  const tunnelResponse = BugTrack.handleTunnelRequestIfMatched(request.raw, reply.raw);
  if (tunnelResponse) {
    await tunnelResponse;
    return reply;
  }
});

app.get('/dsn', async () => process.env.BUGTRACK_DSN);

// The test's last request, so the runner only stops the scenario after every check.
app.get('/done', async () => {
  BugTrack.captureMessage('done');
  return 'ok';
});

app.listen({ port: 0 }).then(() => {
  sendPortToRunner(app.server.address().port);
});
