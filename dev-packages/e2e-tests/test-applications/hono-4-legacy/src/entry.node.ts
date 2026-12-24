import { Hono } from 'hono';
import { bugtrack } from '@bugtrack/hono/node';
import { serve } from '@hono/node-server';
import { addRoutes } from './routes';

const app = new Hono();

app.use(bugtrack(app));

addRoutes(app);

const port = Number(process.env.PORT || 8787);

serve({ fetch: app.fetch, port }, () => {
  console.log(`Hono (Node) listening on port ${port}`);
});
