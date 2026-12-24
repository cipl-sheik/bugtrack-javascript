import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    traceLifecycle: 'static',
  }),
  {
    async fetch(_request, _env, _ctx) {
      throw new Error('This is a test error from the Cloudflare integration tests');
    },
  },
);
