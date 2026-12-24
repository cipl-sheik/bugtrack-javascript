import * as BugTrack from '@bugtrack/cloudflare';
import { DurableObject } from 'cloudflare:workers';

interface Env {
  BUGTRACK_DSN: string;
  COUNTER: DurableObjectNamespace;
}

class CounterImpl extends DurableObject<Env> {
  async fetch(): Promise<Response> {
    const current = ((await this.ctx.storage.get<number>('count')) ?? 0) + 1;
    await this.ctx.storage.put('count', current);
    return Response.json({ count: current });
  }
}

// The Durable Object is already wrapped manually. The auto-instrument transform
// must detect the existing `BugTrack.instrumentDurableObjectWithBugTrack` call and
// leave it untouched — no second wrap — while still wrapping the plain default
// export below.
export const Counter = BugTrack.instrumentDurableObjectWithBugTrack(
  (env: Env) => ({ dsn: env.BUGTRACK_DSN, tracesSampleRate: 1.0 }),
  CounterImpl,
);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/increment') {
      const stub = env.COUNTER.get(env.COUNTER.idFromName('e2e'));
      return stub.fetch(new Request('https://do/increment'));
    }

    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
