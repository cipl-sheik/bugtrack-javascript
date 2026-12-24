import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

const myWorker = {
  async fetch(_request: Request) {
    return new Response('Hello from another worker!');
  },
};

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
  }),
  myWorker,
);
