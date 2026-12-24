import { serve } from '@hono/node-server';
import * as BugTrack from '@bugtrack/node';
import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import { Hono } from 'hono';

// The auto-instrumentation and the manual `honoMiddleware(app)` are both active.
const app = new Hono();
app.use(BugTrack.honoMiddleware(app));

// Counts the BugTrack wrappers around the handler that runs. Both setups wrap, and the router reuses the
// handler list for each request.
function wrapperCount(c) {
  const [matchResultKey] = Object.getOwnPropertySymbols(Object.getPrototypeOf(c.req));
  let handler = c.req[matchResultKey][0][c.req.routeIndex][0][0];
  let count = 0;
  while (handler.__bugtrack_original__) {
    handler = handler.__bugtrack_original__;
    count++;
  }
  return count;
}

// Only one route handler matches, so the SDK does not wrap.
app.get('/users/me', c => c.json({ wrappers: wrapperCount(c) }));

// Two route handlers match, so the SDK wraps them.
app.get('/posts/:id', async (c, next) => {
  if (c.req.param('id') === 'draft') {
    await next();
    return;
  }
  return c.json({ wrappers: wrapperCount(c) });
});
app.get('/posts/*', c => c.json({ wrappers: wrapperCount(c) }));

serve({ fetch: app.fetch, port: 0 }, info => {
  sendPortToRunner(info.port);
});
