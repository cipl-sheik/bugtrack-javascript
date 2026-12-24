import { getTunnelPath } from '@bugtrack/core';

interface Env {
  BUGTRACK_DSN: string;
}

// A plain worker. The `@bugtrack/cloudflare/vite` plugin wraps it with `withBugTrack` at build time,
// with the options from `instrument.server.ts`.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === '/tunnel-path') {
      return new Response(getTunnelPath(env.BUGTRACK_DSN));
    }

    return new Response('app');
  },
};
