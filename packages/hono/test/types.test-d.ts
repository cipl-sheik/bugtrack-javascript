import { honoMiddleware } from '@bugtrack/server-utils';
import { Hono } from 'hono';
import type { Hono as Hono5 } from 'hono-5';
import { describe, it } from 'vitest';
import { bugtrack as bugtrackBun } from '../src/bun/middleware';
import { bugtrack as bugtrackCloudflare } from '../src/cloudflare/middleware';
import { bugtrack as bugtrackDeno } from '../src/deno/middleware';
import { bugtrack as bugtrackNode } from '../src/node/middleware';

type AppEnv = { Bindings: { BUGTRACK_DSN: string }; Variables: { user: string } };

declare const app5: Hono5<AppEnv>;

const dsn = 'https://public@dsn.ingest.bugtrack.io/1337';

describe('Hono 4', () => {
  it('accepts honoMiddleware(app)', () => {
    const app = new Hono<AppEnv>();
    app.use(honoMiddleware(app));

    const api = app.basePath('/api');
    api.use(honoMiddleware(api));
  });

  it('accepts bugtrack(app) from each runtime entry', () => {
    const app = new Hono<AppEnv>();
    app.use(bugtrackNode(app));
    app.use(bugtrackBun(app, { dsn }));
    app.use(bugtrackDeno(app, { dsn }));
    app.use(bugtrackCloudflare(app, env => ({ dsn: env.BUGTRACK_DSN })));

    const api = app.basePath('/api');
    api.use(bugtrackNode(api));
  });
});

describe('Hono 5', () => {
  it('accepts honoMiddleware(app)', () => {
    app5.use(honoMiddleware(app5));

    const api = app5.basePath('/api');
    api.use(honoMiddleware(api));
  });

  // In this package, `bugtrack()` gets its `Hono` type from Hono 4. That class has private members, so a
  // Hono 5 app cannot match it. In a real Hono 5 app, `bugtrack()` gets the Hono 5 types.
  it('rejects bugtrack(app) here, because `hono` is Hono 4 in this package', () => {
    // @ts-expect-error -- Hono 5 app, Hono 4 types
    app5.use(bugtrackNode(app5));
    // @ts-expect-error -- Hono 5 app, Hono 4 types
    app5.use(bugtrackBun(app5, { dsn }));
    // @ts-expect-error -- Hono 5 app, Hono 4 types
    app5.use(bugtrackDeno(app5, { dsn }));
    // @ts-expect-error -- Hono 5 app, Hono 4 types
    app5.use(bugtrackCloudflare(app5, env => ({ dsn: env.BUGTRACK_DSN })));
  });
});
