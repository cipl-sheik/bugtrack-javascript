import * as BugTrack from '@bugtrack/cloudflare';
import { DurableObject } from 'cloudflare:workers';

interface Env {
  BUGTRACK_DSN: string;
  TEST_DURABLE_OBJECT: DurableObjectNamespace;
}

type EchoResult = { calls: number; args: unknown[] };

// The shape of the classes that Void's `defineDurableState()` makes: each RPC method is a property of
// the prototype that is neither writable nor configurable, and it uses private state.
class TestDurableObjectBase extends DurableObject<Env> {
  #calls = 0;

  static {
    Object.defineProperty(this.prototype, 'echo', {
      enumerable: false,
      value(this: TestDurableObjectBase, ...args: unknown[]): EchoResult {
        return { calls: ++this.#calls, args };
      },
    });
  }
}

export const TestDurableObject = BugTrack.instrumentDurableObjectWithBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
  }),
  TestDurableObjectBase,
);

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
    rpcTracePropagationBindings: ['TEST_DURABLE_OBJECT'],
  }),
  {
    async fetch(_request, env) {
      const stub = env.TEST_DURABLE_OBJECT.get(env.TEST_DURABLE_OBJECT.idFromName('test')) as unknown as {
        echo(...args: unknown[]): Promise<EchoResult>;
      };

      return Response.json(await stub.echo('a'));
    },
  } satisfies ExportedHandler<Env>,
);
