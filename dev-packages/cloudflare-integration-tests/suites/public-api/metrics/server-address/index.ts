import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    release: '1.0.0',
    environment: 'test',
    serverName: 'mi-servidor.com',
  }),
  {
    async fetch(_request, _env, _ctx) {
      BugTrack.metrics.count('test.counter', 1, { attributes: { endpoint: '/api/test' } });
      await BugTrack.flush();
      return new Response('OK');
    },
  },
);
