import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    integrations: [BugTrack.httpServerIntegration({ maxRequestBodySize: 'small' })],
  }),
  {
    async fetch(request, _env, _ctx) {
      const url = new URL(request.url);

      if (url.pathname === '/small-body') {
        BugTrack.captureMessage('Small body request');
        return new Response('ok');
      }

      if (url.pathname === '/large-body') {
        BugTrack.captureMessage('Large body request');
        return new Response('ok');
      }

      return new Response('Not found', { status: 404 });
    },
  },
);
