import * as BugTrackCloudflare from '@bugtrack/cloudflare';
import { _INTERNAL_wrapRequestHandler as wrapRequestHandler } from '@bugtrack/cloudflare';
import type { Carrier, GLOBAL_OBJ } from '@bugtrack/core';
import { SDK_VERSION } from '@bugtrack/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setCloudflareExecutionContextFallback } from '../../src/server-common/utils';
import { initCloudflareBugTrackHandle } from '../../src/worker';

vi.mock('@bugtrack/cloudflare', async importOriginal => {
  const actual = await importOriginal<typeof BugTrackCloudflare>();
  return { ...actual, _INTERNAL_wrapRequestHandler: vi.fn(actual._INTERNAL_wrapRequestHandler) };
});

const globalWithBugTrack = globalThis as typeof GLOBAL_OBJ & Carrier;

function getHandlerInput(platformKey: 'context' | 'ctx' = 'context') {
  const options = { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' };
  const request = { foo: 'bar' };
  const context = { bar: 'baz' };

  const event = { request, platform: { [platformKey]: context } };
  const resolve = vi.fn(() => Promise.resolve({}));
  return { options, event, resolve, request, context };
}

describe('initCloudflareBugTrackHandle', () => {
  beforeEach(() => {
    delete globalWithBugTrack.__BUGTRACK__;
    vi.mocked(wrapRequestHandler).mockClear();
  });

  afterEach(() => {
    setCloudflareExecutionContextFallback(undefined);
  });

  it('sets the async context strategy when called', () => {
    vi.spyOn(BugTrackCloudflare, 'setAsyncLocalStorageAsyncContextStrategy');

    initCloudflareBugTrackHandle({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

    expect(BugTrackCloudflare.setAsyncLocalStorageAsyncContextStrategy).toHaveBeenCalledTimes(1);
    expect(
      globalWithBugTrack.__BUGTRACK__ && globalWithBugTrack.__BUGTRACK__[globalWithBugTrack.__BUGTRACK__?.version || '']?.acs,
    ).toBeDefined();
  });

  // `@sveltejs/adapter-cloudflare` 8 renamed `platform.context` to `platform.ctx`
  it.each([
    ['context' as const, 'adapter-cloudflare <= 7'],
    ['ctx' as const, 'adapter-cloudflare 8'],
  ])('calls wrapRequestHandler with the correct arguments, reading platform.%s (%s)', async (platformKey, _adapter) => {
    const { options, event, resolve, request, context } = getHandlerInput(platformKey);

    // @ts-expect-error - resolving an empty object is enough for this test
    vi.mocked(wrapRequestHandler).mockImplementationOnce((_, cb) => cb());

    const handle = initCloudflareBugTrackHandle(options);

    // @ts-expect-error - only passing a partial event object
    await handle({ event, resolve });

    expect(wrapRequestHandler).toHaveBeenCalledTimes(1);
    expect(wrapRequestHandler).toHaveBeenCalledWith(
      {
        // SvelteKit emits its own OpenTelemetry spans, so it opts into the tracer provider rather than
        // inheriting Cloudflare's no-provider default.
        options: expect.objectContaining({
          dsn: options.dsn,
          enableOpenTelemetrySetup: true,
          _extendsDefaultIntegrations: true,
        }),
        request,
        context,
        captureErrors: false,
      },
      expect.any(Function),
    );

    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('does not mark a defaultIntegrations list the user passed as extending the SDK defaults', async () => {
    const { options, event, resolve } = getHandlerInput();

    // @ts-expect-error - resolving an empty object is enough for this test
    vi.mocked(wrapRequestHandler).mockImplementationOnce((_, cb) => cb());

    const handle = initCloudflareBugTrackHandle({ ...options, defaultIntegrations: [] });

    // @ts-expect-error - only passing a partial event object
    await handle({ event, resolve });

    expect(wrapRequestHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({ defaultIntegrations: [], _extendsDefaultIntegrations: false }),
      }),
      expect.any(Function),
    );
  });

  it('sets the SvelteKit SDK metadata', async () => {
    const { options, event, resolve } = getHandlerInput();

    // @ts-expect-error - resolving an empty object is enough for this test
    vi.mocked(wrapRequestHandler).mockImplementationOnce((_, cb) => cb());

    const handle = initCloudflareBugTrackHandle(options);

    // @ts-expect-error - only passing a partial event object
    await handle({ event, resolve });

    expect(wrapRequestHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          _metadata: {
            sdk: {
              name: 'bugtrack.javascript.sveltekit',
              packages: [
                { name: 'npm:@bugtrack/sveltekit', version: SDK_VERSION },
                { name: 'npm:@bugtrack/cloudflare', version: SDK_VERSION },
              ],
              version: SDK_VERSION,
            },
          },
        }),
      }),
      expect.any(Function),
    );
  });

  it('adds flag to skip request isolation in subsequent bugtrack handler', async () => {
    const { options, event, resolve } = getHandlerInput();
    const locals = {};

    // @ts-expect-error - resolving an empty object is enough for this test
    vi.mocked(wrapRequestHandler).mockImplementationOnce((_, cb) => cb());

    const handle = initCloudflareBugTrackHandle(options);

    // @ts-expect-error - only passing a partial event object
    await handle({ event: { ...event, locals }, resolve });

    // @ts-expect-error - this property exists if the handler resolved correctly.
    expect(locals._bugtrackSkipRequestIsolation).toBe(true);
  });

  // `@sveltejs/adapter-cloudflare` >= 8.0.0-next.7 passes no `platform` at all; the `workerd` entry point
  // registers `waitUntil` from `cloudflare:workers` as the fallback instead
  it('calls wrapRequestHandler with the fallback execution context, if no platform data is set', async () => {
    const { options, event, resolve, request } = getHandlerInput();
    // @ts-expect-error - removing platform data
    delete event.platform;
    const fallbackContext = { waitUntil: vi.fn() };
    setCloudflareExecutionContextFallback(() => fallbackContext);

    // @ts-expect-error - resolving an empty object is enough for this test
    vi.mocked(wrapRequestHandler).mockImplementationOnce((_, cb) => cb());

    const handle = initCloudflareBugTrackHandle(options);

    // @ts-expect-error - only passing a partial event object
    await handle({ event, resolve });

    expect(wrapRequestHandler).toHaveBeenCalledTimes(1);
    expect(wrapRequestHandler).toHaveBeenCalledWith(
      expect.objectContaining({ request, context: fallbackContext, captureErrors: false }),
      expect.any(Function),
    );
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('falls back to resolving the event, if no platform data is set', async () => {
    const { options, event, resolve } = getHandlerInput();
    // @ts-expect-error - removing platform data
    delete event.platform;

    // @ts-expect-error - resolving an empty object is enough for this test
    vi.mocked(wrapRequestHandler).mockImplementationOnce((_, cb) => cb());

    const handle = initCloudflareBugTrackHandle(options);

    // @ts-expect-error - only passing a partial event object
    await handle({ event, resolve });

    expect(wrapRequestHandler).not.toHaveBeenCalled();
    expect(resolve).toHaveBeenCalledTimes(1);
  });
});
