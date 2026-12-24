// Only `tsc` in `test:build` reads this file. Nothing runs it.
import * as BugTrack from '@bugtrack/node';
import { Hono } from 'hono';

type AppEnv = { Bindings: { E2E_TEST_DSN: string }; Variables: { user: string } };

const app = new Hono<AppEnv>();
app.use(BugTrack.honoMiddleware(app));
app.use('*', BugTrack.honoMiddleware(app));

const api = app.basePath('/api');
api.use(BugTrack.honoMiddleware(api));
