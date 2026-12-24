import { bugtrack } from '@bugtrack/hono/cloudflare';
import { Hono } from 'hono';

interface Env {
  BUGTRACK_DSN: string;
}

const app = new Hono<{ Bindings: Env }>();

app.use(
  bugtrack(app, {
    dsn: process.env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
  }),
);

app.get('/', c => {
  return c.text('Hello from Hono on Cloudflare!');
});

app.get('/json', c => {
  return c.json({ message: 'Hello from Hono', framework: 'hono', platform: 'cloudflare' });
});

app.get('/error/:param', () => {
  throw new Error('Test error from Hono app');
});

app.get('/hello/:name', c => {
  const name = c.req.param('name');
  return c.text(`Hello, ${name}!`);
});

export default app;
