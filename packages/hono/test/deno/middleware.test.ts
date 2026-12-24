import {
  CLIENT_ADDRESS,
  CLIENT_PORT,
  NETWORK_PEER_ADDRESS,
  NETWORK_PEER_PORT,
  NETWORK_TRANSPORT,
  NETWORK_TYPE,
} from '@bugtrack/conventions/attributes';
import * as BugTrackCore from '@bugtrack/core';
import { SDK_VERSION } from '@bugtrack/core';
import { Hono } from 'hono';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { bugtrack, type HonoDenoOptions } from '../../src/deno/middleware';
import { init } from '../../src/deno/sdk';
import { LOW_QUALITY_TRANSACTION_PATTERNS } from '../../src/shared/lowQualityTransactionPatterns';
import { requestConnInfoAttributes } from '../shared/requestConnInfoAttributes';

vi.mock('@bugtrack/deno', () => ({
  init: vi.fn(),
}));

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
const { init: initDenoMock } = await vi.importMock<typeof import('@bugtrack/deno')>('@bugtrack/deno');

vi.mock('@bugtrack/core', async () => {
  const actual = await vi.importActual('@bugtrack/core');
  return {
    ...actual,
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    applySdkMetadata: vi.fn(actual.applySdkMetadata),
    getClient: vi.fn(() => undefined),
    // Pass-through so console.warn calls inside consoleSandbox are observable in tests
    consoleSandbox: vi.fn((cb: () => unknown) => cb()),
  };
});

const applySdkMetadataMock = BugTrackCore.applySdkMetadata as Mock;
const getClientMock = BugTrackCore.getClient as Mock;

describe('Hono Deno Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('bugtrack middleware', () => {
    it('accepts Hono with custom env types without requiring a cast', () => {
      type CustomEnv = { Bindings: { DATABASE_URL: string }; Variables: { userId: string } };
      const app = new Hono<CustomEnv>();

      const middleware = bugtrack(app, { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2);
    });

    it('calls applySdkMetadata with "hono" and "deno"', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      };

      bugtrack(app, options);

      expect(applySdkMetadataMock).toHaveBeenCalledTimes(1);
      expect(applySdkMetadataMock).toHaveBeenCalledWith(options, 'hono', ['hono', 'deno']);
    });

    it('calls init from @bugtrack/deno when no client exists yet', () => {
      getClientMock.mockReturnValue(undefined);
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      };

      bugtrack(app, options);

      expect(initDenoMock).toHaveBeenCalledTimes(1);
      expect(initDenoMock).toHaveBeenCalledWith(
        expect.objectContaining({
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        }),
      );
    });

    it('sets SDK metadata before calling Deno init', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      };

      bugtrack(app, options);

      const applySdkMetadataCallOrder = applySdkMetadataMock.mock.invocationCallOrder[0];
      const initDenoCallOrder = (initDenoMock as Mock).mock.invocationCallOrder[0];

      expect(applySdkMetadataCallOrder).toBeLessThan(initDenoCallOrder as number);
    });

    it('preserves all user options', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        environment: 'production',
        sampleRate: 0.5,
        tracesSampleRate: 1.0,
        debug: true,
        enableOpenTelemetrySetup: false,
      } satisfies HonoDenoOptions;

      bugtrack(app, options);

      expect(initDenoMock).toHaveBeenCalledWith(
        expect.objectContaining({
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
          environment: 'production',
          sampleRate: 0.5,
          tracesSampleRate: 1.0,
          debug: true,
          enableOpenTelemetrySetup: false,
        }),
      );
    });

    it('returns a middleware handler function', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      };

      const middleware = bugtrack(app, options);

      expect(middleware).toBeDefined();
      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2); // Hono middleware takes (context, next)
    });

    it('returns an async middleware handler', () => {
      const app = new Hono();
      const middleware = bugtrack(app, {});

      expect(middleware.constructor.name).toBe('AsyncFunction');
    });

    it('passes an integrations function to initDeno (never a raw array)', () => {
      const app = new Hono();
      bugtrack(app, { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      const callArgs = (initDenoMock as Mock).mock.calls[0]?.[0];
      expect(typeof callArgs.integrations).toBe('function');
    });

    it('includes hono SDK metadata', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      };

      bugtrack(app, options);

      expect(initDenoMock).toHaveBeenCalledWith(
        expect.objectContaining({
          _metadata: expect.objectContaining({
            sdk: expect.objectContaining({
              name: 'bugtrack.javascript.hono',
              version: SDK_VERSION,
              packages: [
                { name: 'npm:@bugtrack/hono', version: SDK_VERSION },
                { name: 'npm:@bugtrack/deno', version: SDK_VERSION },
              ],
            }),
          }),
        }),
      );
    });
  });

  describe('double-init guard', () => {
    it('does not re-initialize when BugTrack is already initialized', () => {
      const fakeClient = { getOptions: () => ({}) };
      getClientMock.mockReturnValue(fakeClient as unknown as BugTrackCore.Client);

      const app = new Hono();
      bugtrack(app, { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(initDenoMock).not.toHaveBeenCalled();
    });

    it('returns the existing client when BugTrack is already initialized', () => {
      const fakeClient = { getOptions: () => ({}) };
      getClientMock.mockReturnValue(fakeClient as unknown as BugTrackCore.Client);

      expect(init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' })).toBe(fakeClient);
      expect(initDenoMock).not.toHaveBeenCalled();
    });

    it('emits a console.warn directing to remove the duplicate init call when BugTrack is already initialized', () => {
      const warnSpy = vi.spyOn(console, 'warn');
      const fakeClient = { getOptions: () => ({}) };
      getClientMock.mockReturnValue(fakeClient as unknown as BugTrackCore.Client);

      const app = new Hono();
      bugtrack(app, { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('BugTrack is already initialized'));
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Remove the `BugTrack.init()` call'));
    });

    it('does not emit a console.warn when no client exists yet', () => {
      const warnSpy = vi.spyOn(console, 'warn');
      getClientMock.mockReturnValue(undefined);

      const app = new Hono();
      bugtrack(app, { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('always calls init regardless of whether a client already exists', () => {
      getClientMock.mockReturnValue(undefined);

      init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(initDenoMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('ignoreSpans (low-quality transaction filtering)', () => {
    it('adds default low-quality transaction patterns to ignoreSpans', () => {
      const app = new Hono();
      bugtrack(app, { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      const callArgs = (initDenoMock as Mock).mock.calls[0]?.[0];
      expect(callArgs.ignoreSpans).toEqual(expect.arrayContaining(LOW_QUALITY_TRANSACTION_PATTERNS));
    });

    it('preserves user-supplied ignoreSpans and appends defaults', () => {
      const app = new Hono();
      const userPattern = /^GET \/health$/;
      bugtrack(app, {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        ignoreSpans: [userPattern],
      });

      const callArgs = (initDenoMock as Mock).mock.calls[0]?.[0];
      expect(callArgs.ignoreSpans[0]).toBe(userPattern);
      expect(callArgs.ignoreSpans).toEqual(expect.arrayContaining(LOW_QUALITY_TRANSACTION_PATTERNS));
    });

    it('handles undefined ignoreSpans gracefully', () => {
      const app = new Hono();
      bugtrack(app, { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      const callArgs = (initDenoMock as Mock).mock.calls[0]?.[0];
      expect(callArgs.ignoreSpans).toHaveLength(LOW_QUALITY_TRANSACTION_PATTERNS.length);
    });
  });
});

describe('Hono Deno Middleware — connection info', () => {
  it('reads the `remoteAddr` of the serve handler info', async () => {
    const middleware = bugtrack(new Hono(), { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });
    // `Deno.serve` passes the `ServeHandlerInfo` to `app.fetch` as `env`.
    const env = { remoteAddr: { hostname: '127.0.0.1', port: 54321, transport: 'tcp' } };

    const attributes = await requestConnInfoAttributes(middleware, { env });

    expect(attributes[CLIENT_ADDRESS]).toBe('127.0.0.1');
    expect(attributes[CLIENT_PORT]).toBe(54321);
    expect(attributes[NETWORK_PEER_ADDRESS]).toBe('127.0.0.1');
    expect(attributes[NETWORK_PEER_PORT]).toBe(54321);
    expect(attributes[NETWORK_TRANSPORT]).toBe('tcp');
    expect(attributes).not.toHaveProperty(NETWORK_TYPE);
  });
});
