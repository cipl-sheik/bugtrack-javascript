import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

const handler = {
  async fetch(request: Request, _env: Env, _ctx: ExecutionContext) {
    if (request.url.includes('/error')) {
      throw new Error('Test error from double-instrumented worker');
    }
    return new Response('ok');
  },
};

// Deliberately call withBugTrack twice on the same handler object.
// This simulates scenarios where the module is re-evaluated or the handler
// is wrapped multiple times. The SDK should handle this gracefully
// without double-wrapping (which would cause duplicate error reports).
const once = BugTrack.withBugTrack((env: Env) => ({ dsn: env.BUGTRACK_DSN }), handler);
export default BugTrack.withBugTrack((env: Env) => ({ dsn: env.BUGTRACK_DSN }), once);
