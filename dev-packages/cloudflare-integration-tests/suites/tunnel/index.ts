import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

const handler: ExportedHandler<Env> = BugTrack.withBugTrack((env: Env) => ({ dsn: env.BUGTRACK_DSN }), {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/dsn') {
      return new Response(env.BUGTRACK_DSN);
    }
    if (pathname === '/done') {
      BugTrack.captureMessage('done');
      return new Response('done');
    }

    return (await BugTrack.handleTunnelRequestIfMatched(request)) ?? new Response('app');
  },
});

export default {
  async fetch(request, env, ctx) {
    // There's no client before `withBugTrack`, so the tunnel has to be named.
    const tunnelResponse = BugTrack.handleTunnelRequestIfMatched(request, {
      allowedDsns: [env.BUGTRACK_DSN],
      basePath: '/outside',
    });

    return tunnelResponse ?? handler.fetch!(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
