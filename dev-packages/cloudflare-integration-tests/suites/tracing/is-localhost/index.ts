import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1,
  }),
  {
    async fetch(_request, _env, _ctx) {
      BugTrack.startSpan({ name: 'child-span' }, () => {
        // noop
      });
      return Response.json({ status: 'ok' });
    },
  },
);
