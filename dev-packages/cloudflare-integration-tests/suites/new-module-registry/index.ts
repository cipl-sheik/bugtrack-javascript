import * as BugTrack from '@bugtrack/cloudflare';
import { DurableObject } from 'cloudflare:workers';

interface Env {
  BUGTRACK_DSN: string;
  TEST_DURABLE_OBJECT: DurableObjectNamespace<TestDurableObject>;
}

export class TestDurableObject extends DurableObject<Env> {
  async sayHello(name: string): Promise<string> {
    return `Hello, ${name}`;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    // `import.meta.resolve` only exists with the new module registry.
    if (pathname === '/import-meta-resolve') {
      return new Response(typeof import.meta.resolve);
    }

    if (pathname === '/error') {
      throw new Error('Error with the new module registry');
    }

    if (pathname === '/durable-object') {
      const stub = env.TEST_DURABLE_OBJECT.get(env.TEST_DURABLE_OBJECT.idFromName('test'));
      return new Response(await stub.sayHello('world'));
    }

    BugTrack.startSpan({ name: 'test-span', op: 'test' }, () => {});
    return new Response('OK');
  },
} satisfies ExportedHandler<Env>;
