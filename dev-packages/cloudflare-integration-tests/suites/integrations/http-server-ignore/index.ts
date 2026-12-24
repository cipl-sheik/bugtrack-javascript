import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    integrations: [
      BugTrack.httpServerIntegration({
        ignoreRequestBody: url => url.includes('/health') || url.includes('/upload'),
      }),
    ],
  }),
  {
    async fetch(request, _env, _ctx) {
      const url = new URL(request.url);

      if (url.pathname === '/health') {
        BugTrack.captureMessage('Health check');
        return new Response('ok');
      }

      if (url.pathname === '/upload') {
        BugTrack.captureMessage('Upload request');
        return new Response('ok');
      }

      if (url.pathname === '/api') {
        BugTrack.captureMessage('API request');
        return new Response('ok');
      }

      return new Response('Not found', { status: 404 });
    },
  },
);
