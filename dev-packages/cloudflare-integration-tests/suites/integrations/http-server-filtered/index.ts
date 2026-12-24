import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    integrations: integrations => integrations.filter(i => i.name !== 'HttpServer'),
  }),
  {
    async fetch(_request, _env, _ctx) {
      BugTrack.captureMessage('POST with filtered integration');
      return new Response('ok');
    },
  },
);
