import type { CloudflareOptions } from '@bugtrack/cloudflare';
import { serveTunnelIntegration } from '@bugtrack/cloudflare';
import { wrapRequestHandler } from '@bugtrack/cloudflare/request';
import type { Integration } from '@bugtrack/core';
import { getTunnelPath, SDK_VERSION } from '@bugtrack/core';
import type { NitroApp } from 'nitropack';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import cloudflareEntryPlugin from '../../../src/runtime/plugins/cloudflare-entry.server';
import { bugtrackCloudflareNitroPlugin } from '../../../src/runtime/plugins/bugtrack-cloudflare.server';

vi.mock('@bugtrack/core', async () => ({
  ...(await vi.importActual<object>('@bugtrack/core')),
  consoleSandbox: (callback: () => void) => callback(),
}));

vi.mock('@bugtrack/cloudflare/request', () => ({
  wrapRequestHandler: vi.fn((_options: unknown, callback: () => unknown) => callback()),
}));

const DSN = 'https://public@dsn.ingest.bugtrack.io/1337';

const NUXT_SDK_METADATA = {
  optionsSetByUser: ['dsn'],
  sdk: {
    name: 'bugtrack.javascript.nuxt',
    packages: [
      { name: 'npm:@bugtrack/nuxt', version: SDK_VERSION },
      { name: 'npm:@bugtrack/cloudflare', version: SDK_VERSION },
    ],
    version: SDK_VERSION,
  },
};

async function handleRequest(
  options: CloudflareOptions,
  { path = '/api/db-mysql', method = 'GET', body }: { path?: string; method?: string; body?: string } = {},
): Promise<{ response: unknown; localFetch: ReturnType<typeof vi.fn> }> {
  const localFetch = vi.fn(() => new Response('app'));
  const nitroApp = { localFetch, hooks: { hook: vi.fn() } } as unknown as NitroApp;
  bugtrackCloudflareNitroPlugin(options)(nitroApp);

  const event = {
    protocol: 'https:',
    host: 'example.com',
    method,
    headers: body ? { 'content-length': String(body.length) } : {},
    body,
    context: { cf: {}, cloudflare: { context: { waitUntil: vi.fn(), passThroughOnException: vi.fn() } } },
  };
  const response = await nitroApp.localFetch(path, event as unknown as RequestInit);

  return { response, localFetch };
}

describe('bugtrackCloudflareNitroPlugin', () => {
  beforeEach(() => {
    vi.mocked(wrapRequestHandler).mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (globalThis as { __BUGTRACK_NUXT_CLOUDFLARE_ENTRY_WRAPPED__?: boolean })
      .__BUGTRACK_NUXT_CLOUDFLARE_ENTRY_WRAPPED__;
  });

  it('passes a defaultIntegrations list that extends the SDK defaults', async () => {
    await handleRequest({ dsn: DSN });

    expect(wrapRequestHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          defaultIntegrations: expect.any(Array),
          _extendsDefaultIntegrations: true,
        }),
      }),
      expect.any(Function),
    );
  });

  it('does not mark a defaultIntegrations list the user passed as extending the SDK defaults', async () => {
    await handleRequest({ dsn: DSN, defaultIntegrations: [] });

    expect(wrapRequestHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({ defaultIntegrations: [], _extendsDefaultIntegrations: false }),
      }),
      expect.any(Function),
    );
  });

  it('adds the integration for the tracing channels of Nuxt to the integrations of the app', async () => {
    let options: CloudflareOptions | undefined;
    vi.mocked(wrapRequestHandler).mockImplementationOnce(async (wrapperOptions, callback) => {
      options = wrapperOptions.options;
      return callback();
    });

    await handleRequest({ dsn: DSN, integrations: [serveTunnelIntegration()] });

    const integrations = options?.integrations as (defaultIntegrations: Integration[]) => Integration[];
    expect(integrations([{ name: 'Fetch' }]).map(integration => integration.name)).toEqual([
      'Fetch',
      'NuxtTracingChannel',
      'ServeTunnel',
    ]);
  });

  it('answers a managed tunnel request with the body Nitro read', async () => {
    const actual = await vi.importActual<{ wrapRequestHandler: typeof wrapRequestHandler }>(
      '@bugtrack/cloudflare/request',
    );
    vi.mocked(wrapRequestHandler).mockImplementationOnce(actual.wrapRequestHandler);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));
    const envelope = `${JSON.stringify({ dsn: DSN })}\n${JSON.stringify({ type: 'event' })}\n{}`;

    const { response, localFetch } = await handleRequest(
      { dsn: DSN, integrations: [serveTunnelIntegration()] },
      { path: getTunnelPath(DSN), method: 'POST', body: envelope },
    );

    expect((response as Response).status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('dsn.ingest.bugtrack.io/api/1337/envelope/'),
      expect.objectContaining({ method: 'POST' }),
    );
    expect(localFetch).not.toHaveBeenCalled();
  });

  it('sets the Nuxt SDK metadata', async () => {
    await handleRequest({ dsn: DSN });

    expect(wrapRequestHandler).toHaveBeenCalledWith(
      expect.objectContaining({ options: expect.objectContaining({ _metadata: NUXT_SDK_METADATA }) }),
      expect.any(Function),
    );
  });

  it('sets the Nuxt SDK metadata on Nitro v3', async () => {
    const nitroApp = { fetch: vi.fn(), hooks: { hook: vi.fn() } } as unknown as NitroApp & {
      fetch: (request: Request) => Promise<Response>;
    };
    bugtrackCloudflareNitroPlugin({ dsn: DSN })(nitroApp);

    const request = Object.assign(new Request('https://example.com/'), { runtime: { cloudflare: { context: {} } } });
    await nitroApp.fetch(request);

    expect(wrapRequestHandler).toHaveBeenCalledWith(
      expect.objectContaining({ options: expect.objectContaining({ _metadata: NUXT_SDK_METADATA }) }),
      expect.any(Function),
    );
  });

  it('does not wrap an internal `$fetch` on Nitro v3, which has no Worker context', async () => {
    const fetch = vi.fn(() => Promise.resolve(new Response('app')));
    const nitroApp = { fetch, hooks: { hook: vi.fn() } } as unknown as NitroApp & {
      fetch: (request: Request) => Promise<Response>;
    };
    bugtrackCloudflareNitroPlugin({ dsn: DSN })(nitroApp);

    const request = new Request('https://example.com/api/internal');
    await nitroApp.fetch(request);

    expect(fetch).toHaveBeenCalledWith(request);
    expect(wrapRequestHandler).not.toHaveBeenCalled();
  });

  it('does nothing after the Nitro plugin of the `bugtrack.cloudflare.config.ts` setup ran', () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const localFetch = vi.fn();
    const hook = vi.fn();
    const nitroApp = { localFetch, hooks: { hook } } as unknown as NitroApp;

    cloudflareEntryPlugin({ hooks: { hook: vi.fn() } } as unknown as NitroApp);
    bugtrackCloudflareNitroPlugin({ dsn: DSN })(nitroApp);

    expect(nitroApp.localFetch).toBe(localFetch);
    expect(hook).not.toHaveBeenCalled();
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      '[BugTrack] `bugtrackCloudflareNitroPlugin` does nothing, because BugTrack sets up the SDK from `bugtrack.cloudflare.config.ts`. Remove the plugin.',
    );
  });
});
