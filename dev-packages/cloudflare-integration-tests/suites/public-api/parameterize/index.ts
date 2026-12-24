import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

// A plain worker. The `@bugtrack/cloudflare/vite` plugin wraps it with `withBugTrack` at build time,
// with the options from `instrument.server.ts`.
export default {
  async fetch(): Promise<Response> {
    const userId = 42;
    BugTrack.captureMessage(BugTrack.parameterize`User ${userId} logged in`);
    return new Response('ok');
  },
} satisfies ExportedHandler<Env>;
