import { DurableObject, WorkerEntrypoint, WorkflowEntrypoint } from 'cloudflare:workers';
import { describe, it } from 'vitest';
import type { CloudflareOptions } from '../src/client';
import { defineCloudflareOptions } from '../src/defineCloudflareOptions';
import { instrumentAgentWithBugTrack, instrumentDurableObjectWithBugTrack } from '../src/durableobject';
import { instrumentWorkerEntrypoint } from '../src/instrumentations/instrumentWorkerEntrypoint';
import { bugtrackPagesPlugin } from '../src/pages-plugin';
import { withBugTrack } from '../src/withBugTrack';
import { instrumentWorkflowWithBugTrack } from '../src/workflows';

interface TestEnv {
  BUGTRACK_DSN: string;
}

const dsn = 'https://public@dsn.ingest.bugtrack.io/1337';

const handler = {
  fetch(): Response {
    return new Response('ok');
  },
} satisfies ExportedHandler<TestEnv>;

class TestDurableObject extends DurableObject<TestEnv> {}

class TestWorkerEntrypoint extends WorkerEntrypoint<TestEnv> {
  public ping(): string {
    return 'pong';
  }
}

class TestWorkflow extends WorkflowEntrypoint<TestEnv> {
  public async run(): Promise<void> {}
}

declare const flag: boolean;
declare const preTypedOptions: CloudflareOptions;
declare const makeOptions: () => CloudflareOptions;

// The options callback returns a *fresh* object literal across a function boundary, where
// TypeScript's excess property check does not reach. `StrictCloudflareOptions` restores it —
// without these assertions a typo like `tracesSampleRte` silently compiles.
//
// Keep each asserted call on a single line: the formatter wraps longer calls and would move
// the `@ts-expect-error` directive away from the line the error is reported on.
describe('options are checked for unknown keys', () => {
  it('rejects an unknown key alongside valid ones', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    withBugTrack(env => ({ dsn: env.BUGTRACK_DSN, wrongKey: 123 }), handler);
  });

  it('rejects an options object where every key is unknown', () => {
    // @ts-expect-error - `tracesSampleRte` is a typo for `tracesSampleRate`
    withBugTrack(() => ({ tracesSampleRte: 1 }), handler);
  });

  it('rejects a wrong value type on a known key', () => {
    // @ts-expect-error - `tracesSampleRate` is a number
    withBugTrack(() => ({ dsn, tracesSampleRate: 'high' }), handler);
  });

  it('rejects a callback returning a function instead of options', () => {
    // @ts-expect-error - the options factory was returned instead of called
    withBugTrack(() => makeOptions, handler);
  });

  it('rejects unknown keys in instrumentDurableObjectWithBugTrack', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    instrumentDurableObjectWithBugTrack(() => ({ dsn, wrongKey: 1 }), TestDurableObject);
  });

  it('rejects unknown keys in instrumentAgentWithBugTrack', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    instrumentAgentWithBugTrack(() => ({ dsn, wrongKey: 1 }), TestDurableObject);
  });

  it('rejects unknown keys in instrumentWorkerEntrypoint', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    instrumentWorkerEntrypoint(() => ({ dsn, wrongKey: 1 }), TestWorkerEntrypoint);
  });

  it('rejects unknown keys in instrumentWorkflowWithBugTrack', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    instrumentWorkflowWithBugTrack(() => ({ dsn, wrongKey: 1 }), TestWorkflow);
  });

  it('rejects unknown keys in defineCloudflareOptions', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    defineCloudflareOptions(() => ({ dsn, wrongKey: 1 }));
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    defineCloudflareOptions({ dsn, wrongKey: 1 });
  });

  it('rejects unknown keys in bugtrackPagesPlugin', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    bugtrackPagesPlugin(() => ({ dsn, wrongKey: 1 }));
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    bugtrackPagesPlugin({ dsn, wrongKey: 1 });
  });
});

describe('valid options keep compiling', () => {
  it('accepts known keys, including Cloudflare-specific ones', () => {
    withBugTrack(
      env => ({
        dsn: env.BUGTRACK_DSN,
        tracesSampleRate: 1,
        serverName: 'my-worker',
        rpcTracePropagationBindings: ['ORDERS', /^SVC_/],
        durableObjectSqlSpanAllowlist: ['cf_my_table', /^cf_reports_/],
        isStreamingResponse: (response, request) =>
          request.url.endsWith('.data') ? true : response.headers.has('content-length') ? false : undefined,
        beforeSend: event => event,
        integrations: [],
      }),
      handler,
    );
  });

  it('accepts arbitrary keys under `_experiments`', () => {
    withBugTrack(() => ({ _experiments: { someExperimentalFlag: true } }), handler);
  });

  it('accepts an undefined return, conditional or not', () => {
    withBugTrack(() => undefined, handler);
    withBugTrack(() => (flag ? { dsn } : undefined), handler);
  });

  it('accepts a pre-typed options object and spreads of it', () => {
    withBugTrack(() => preTypedOptions, handler);
    withBugTrack(() => ({ ...preTypedOptions, dsn }), handler);
  });

  it('still infers the env from the handler', () => {
    withBugTrack(env => {
      const envDsn: string = env.BUGTRACK_DSN;
      return { dsn: envDsn };
    }, handler);
  });
});
