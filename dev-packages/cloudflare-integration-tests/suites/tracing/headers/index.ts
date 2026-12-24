import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
  SERVER_URL: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    propagateTraceparent: true,
  }),
  {
    async fetch(_request, env, _ctx) {
      await fetch(env.SERVER_URL);
      throw new Error('Test error to capture trace headers');
    },
  },
);
