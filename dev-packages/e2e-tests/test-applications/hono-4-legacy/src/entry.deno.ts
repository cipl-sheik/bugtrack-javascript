import { Hono } from 'hono';
import { bugtrack } from '@bugtrack/hono/deno';
import { addRoutes } from './routes';

const app = new Hono();

app.use(
  bugtrack(app, {
    dsn: Deno.env.get('E2E_TEST_DSN'),
    environment: 'qa',
    tracesSampleRate: 1.0,
    tunnel: 'http://localhost:3031/',
  }),
);

addRoutes(app);

const port = Number(Deno.env.get('PORT') || 8787);

Deno.serve({ port }, app.fetch);
