import * as BugTrack from '@bugtrack/cloudflare';
import { WorkerEntrypoint } from 'cloudflare:workers';

interface Env {
  BUGTRACK_DSN: string;
}

class GreeterImpl extends WorkerEntrypoint<Env> {
  async fetch(): Promise<Response> {
    return new Response('Hello from the entrypoint');
  }
}

// Manually instrumented here, in a module separate from the worker entry, which
// only imports and re-exports the wrapped class.
export const GreeterEntrypoint = BugTrack.withBugTrack(
  (env: Env) => ({ dsn: env.BUGTRACK_DSN, tracesSampleRate: 1.0 }),
  GreeterImpl,
);
