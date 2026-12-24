import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
  SERVER_URL: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 0,
    ignoreSpans: [{ attributes: { 'bugtrack.op': 'http.client' } }],
    tracePropagationTargets: [env.SERVER_URL],
  }),
  {
    async fetch(_request, env, _ctx) {
      await fetch(`${env.SERVER_URL}/outgoing`);
      return Response.json({ status: 'ok' });
    },
  },
);
