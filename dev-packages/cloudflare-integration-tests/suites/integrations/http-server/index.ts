import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    attachStacktrace: false,
  }),
  {
    async fetch(request, _env, _ctx) {
      const url = new URL(request.url);

      if (url.pathname === '/post-json') {
        BugTrack.captureMessage('POST JSON request');
        return new Response('ok');
      }

      if (url.pathname === '/post-form') {
        BugTrack.captureMessage('POST form request');
        return new Response('ok');
      }

      if (url.pathname === '/post-text') {
        BugTrack.captureMessage('POST text request');
        return new Response('ok');
      }

      if (url.pathname === '/post-no-body') {
        BugTrack.captureMessage('POST no body request');
        return new Response('ok');
      }

      return new Response('Not found', { status: 404 });
    },
  },
);
