// Only `tsc` in `test:build` reads this file. Nothing runs it.
import { bugtrack as bugtrackBun } from '@bugtrack/hono/bun';
import { bugtrack as bugtrackCloudflare } from '@bugtrack/hono/cloudflare';
import { bugtrack as bugtrackDeno } from '@bugtrack/hono/deno';
import { bugtrack as bugtrackNode } from '@bugtrack/hono/node';
import { Hono } from 'hono';

type AppEnv = { Bindings: { E2E_TEST_DSN: string }; Variables: { user: string } };

const dsn = 'https://public@dsn.ingest.bugtrack.io/1337';

const app = new Hono<AppEnv>();
app.use(bugtrackNode(app));
app.use(bugtrackBun(app, { dsn }));
app.use(bugtrackDeno(app, { dsn }));
app.use(bugtrackCloudflare(app, env => ({ dsn: env.E2E_TEST_DSN })));

const api = app.basePath('/api');
api.use(bugtrackNode(api));
