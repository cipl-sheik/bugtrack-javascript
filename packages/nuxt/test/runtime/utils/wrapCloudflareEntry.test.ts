// @vitest-environment node
import type { ExportedHandler } from '@cloudflare/workers-types';
import { URL_PATH } from '@bugtrack/conventions/attributes';
import { HTTP_SERVER } from '@bugtrack/conventions/op';
import type { Integration } from '@bugtrack/core';
import { SDK_VERSION } from '@bugtrack/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  wrapNitroCloudflareEntryWithBugTrack,
  wrapNitroDurableObjectWithBugTrack,
} from '../../../src/runtime/utils/wrapCloudflareEntry';

const cloudflareWorkers = vi.hoisted(() => {
  let currentEnv: unknown;

  return {
    withEnv: <T>(env: unknown, callback: () => T): T => {
      const previousEnv = currentEnv;
      currentEnv = env;
      try {
        return callback();
      } finally {
        currentEnv = previousEnv;
      }
    },
    getEnv: (): unknown => currentEnv,
    // Like the `env` of workerd, it reads from the value of `withEnv`.
    env: new Proxy({}, { get: (_target, prop) => (currentEnv as Record<PropertyKey, unknown> | undefined)?.[prop] }),
  };
});

vi.mock('cloudflare:workers', () => ({ withEnv: cloudflareWorkers.withEnv }));

vi.mock('@bugtrack/cloudflare', () => ({
  withBugTrack: (optionsCallback: unknown, handler: unknown) => ({ optionsCallback, handler }),
  instrumentDurableObjectWithBugTrack: (optionsCallback: unknown, DurableObjectClass: unknown) => ({
    optionsCallback,
    DurableObjectClass,
  }),
}));

type ResolveIntegrations = (defaultIntegrations: Integration[]) => Integration[];

type WrappedHandler = {
  optionsCallback: (env: unknown) => unknown;
  handler: Record<string, (event: unknown, env: unknown, context: unknown) => unknown>;
};

type WrappedDurableObject = {
  optionsCallback: (env: unknown) => unknown;
  DurableObjectClass: new (state: unknown, env: unknown) => { fetch: () => unknown };
};

describe('wrapNitroCloudflareEntryWithBugTrack', () => {
  it('runs each handler with the `env` it gets as the `env` of `cloudflare:workers`', () => {
    const handler = { fetch: () => cloudflareWorkers.getEnv(), queue: () => cloudflareWorkers.getEnv() };
    const env = { DB: 'instrumented D1 binding' };

    const wrapped = wrapNitroCloudflareEntryWithBugTrack(
      () => ({}),
      handler as unknown as ExportedHandler,
    ) as unknown as WrappedHandler;

    expect(wrapped.handler.fetch?.({}, env, {})).toBe(env);
    expect(wrapped.handler.queue?.({ messages: [] }, env, {})).toBe(env);
    expect(cloudflareWorkers.getEnv()).toBeUndefined();
  });

  it('lets a handler read a binding when it is called with the `env` of `cloudflare:workers`', () => {
    const handler = { fetch: (_event: unknown, env: { DB: string }) => env.DB };
    // `withBugTrack` passes a proxy of the `env` that the handler gets.
    const instrumentedWorkersEnv = new Proxy(cloudflareWorkers.env, {});

    const wrapped = wrapNitroCloudflareEntryWithBugTrack(
      () => ({}),
      handler as unknown as ExportedHandler,
    ) as unknown as WrappedHandler;

    expect(
      cloudflareWorkers.withEnv({ DB: 'D1 binding' }, () => wrapped.handler.fetch?.({}, instrumentedWorkersEnv, {})),
    ).toBe('D1 binding');
  });

  it('passes the options of the app with the Nuxt SDK metadata to `withBugTrack`', () => {
    const wrapped = wrapNitroCloudflareEntryWithBugTrack(
      env => ({ dsn: (env as { BUGTRACK_DSN: string }).BUGTRACK_DSN }),
      {},
    ) as unknown as WrappedHandler;

    expect(wrapped.optionsCallback({ BUGTRACK_DSN: 'https://public@dsn.ingest.bugtrack.io/1337' })).toEqual({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      _metadata: {
        optionsSetByUser: ['dsn'],
        sdk: {
          name: 'bugtrack.javascript.nuxt',
          version: SDK_VERSION,
          packages: [
            { name: 'npm:@bugtrack/nuxt', version: SDK_VERSION },
            { name: 'npm:@bugtrack/cloudflare', version: SDK_VERSION },
          ],
        },
      },
      integrations: expect.any(Function),
      ignoreSpans: [],
    });
  });

  it('adds the integration for the tracing channels of Nuxt to the integrations of the app', () => {
    const wrapped = wrapNitroCloudflareEntryWithBugTrack(
      () => ({ integrations: [{ name: 'AppIntegration' }] }),
      {},
    ) as unknown as WrappedHandler;

    const { integrations } = wrapped.optionsCallback({}) as { integrations: ResolveIntegrations };

    expect(integrations([{ name: 'Fetch' }]).map(integration => integration.name)).toEqual([
      'Fetch',
      'NuxtTracingChannel',
      'AppIntegration',
    ]);
  });

  it('ignores the server spans of requests to the build output after the `ignoreSpans` of the app', () => {
    const healthCheckFilter = { attributes: { [URL_PATH]: '/health' } };
    const wrapped = wrapNitroCloudflareEntryWithBugTrack(
      () => ({ ignoreSpans: [healthCheckFilter] }),
      {},
      '/shop/_nuxt/',
    ) as unknown as WrappedHandler;

    const options = wrapped.optionsCallback({}) as { ignoreSpans: unknown[] };

    expect(options.ignoreSpans).toEqual([
      healthCheckFilter,
      { op: HTTP_SERVER, attributes: { [URL_PATH]: /^\/shop\/_nuxt\// } },
    ]);
  });

  it('does not report the build output filter as an option that the app set', () => {
    const wrapped = wrapNitroCloudflareEntryWithBugTrack(
      () => ({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' }),
      {},
      '/_nuxt/',
    ) as unknown as WrappedHandler;

    const options = wrapped.optionsCallback({}) as { _metadata: { optionsSetByUser: string[] } };

    expect(options._metadata.optionsSetByUser).toEqual(['dsn']);
  });
});

describe('wrapNitroDurableObjectWithBugTrack', () => {
  class NitroDurableObject {
    public constructor(
      _state: unknown,
      public env: unknown,
    ) {}

    public fetch(): unknown {
      return cloudflareWorkers.getEnv();
    }
  }

  it('runs each method with `this.env` as the `env` of `cloudflare:workers` and keeps its name', () => {
    const env = { DB: 'instrumented D1 binding' };

    const { DurableObjectClass } = wrapNitroDurableObjectWithBugTrack(
      () => ({}),
      NitroDurableObject,
    ) as unknown as WrappedDurableObject;
    const durableObject = new DurableObjectClass({}, env);

    expect(durableObject).toBeInstanceOf(NitroDurableObject);
    expect(durableObject.fetch()).toBe(env);
    expect(durableObject.fetch.name).toBe('fetch');
  });

  it('passes the options of the app with the Nuxt SDK metadata to `instrumentDurableObjectWithBugTrack`', () => {
    const { optionsCallback } = wrapNitroDurableObjectWithBugTrack(
      () => ({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' }),
      NitroDurableObject,
    ) as unknown as WrappedDurableObject;

    expect(optionsCallback({})).toEqual({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      _metadata: {
        optionsSetByUser: ['dsn'],
        sdk: {
          name: 'bugtrack.javascript.nuxt',
          version: SDK_VERSION,
          packages: [
            { name: 'npm:@bugtrack/nuxt', version: SDK_VERSION },
            { name: 'npm:@bugtrack/cloudflare', version: SDK_VERSION },
          ],
        },
      },
      integrations: expect.any(Function),
    });
  });

  it('adds the integration for the tracing channels of Nuxt', () => {
    const { optionsCallback } = wrapNitroDurableObjectWithBugTrack(
      () => ({}),
      NitroDurableObject,
    ) as unknown as WrappedDurableObject;

    const { integrations } = optionsCallback({}) as { integrations: ResolveIntegrations };

    expect(integrations([{ name: 'Fetch' }]).map(integration => integration.name)).toEqual([
      'Fetch',
      'NuxtTracingChannel',
    ]);
  });
});

describe('without `withEnv` in `cloudflare:workers`', () => {
  afterEach(() => {
    vi.doUnmock('cloudflare:workers');
  });

  it('calls the handlers directly', async () => {
    vi.resetModules();
    vi.doMock('cloudflare:workers', () => ({ withEnv: undefined }));
    const { wrapNitroCloudflareEntryWithBugTrack: wrapWithoutWithEnv } =
      await import('../../../src/runtime/utils/wrapCloudflareEntry');
    const env = { DB: 'D1 binding' };

    const wrapped = wrapWithoutWithEnv(() => ({}), {
      fetch: (_request: unknown, handlerEnv: unknown) => handlerEnv,
    } as unknown as ExportedHandler) as unknown as WrappedHandler;

    expect(wrapped.handler.fetch?.({}, env, {})).toBe(env);
  });
});
