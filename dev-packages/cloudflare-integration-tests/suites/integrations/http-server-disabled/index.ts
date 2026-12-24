import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    integrations: [BugTrack.httpServerIntegration({ maxRequestBodySize: 'none' })],
  }),
  {
    async fetch(_request, _env, _ctx) {
      BugTrack.captureMessage('POST with disabled body capture');
      return new Response('ok');
    },
  },
);
