import * as BugTrack from '@bugtrack/node';
import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import Koa from 'koa';

BugTrack.init({ dsn: process.env.BUGTRACK_DSN });

const app = new Koa();

app.use(async (ctx, next) => {
  const tunnelResponse = BugTrack.handleTunnelRequestIfMatched(ctx.req, ctx.res);
  if (tunnelResponse) {
    await tunnelResponse;
    return;
  }

  await next();
});

app.use(ctx => {
  // `/done` is the test's last request, so the runner only stops the scenario after every check.
  if (ctx.path === '/done') {
    BugTrack.captureMessage('done');
  }
  ctx.body = ctx.path === '/dsn' ? process.env.BUGTRACK_DSN : 'app';
});

const server = app.listen(0, () => {
  sendPortToRunner(server.address().port);
});
