import {
  CLIENT_ADDRESS,
  CLIENT_PORT,
  NETWORK_PEER_ADDRESS,
  NETWORK_PEER_PORT,
  NETWORK_TRANSPORT,
  NETWORK_TYPE,
} from '@bugtrack/conventions/attributes';
import * as BugTrackCloudflare from '@bugtrack/cloudflare';
import * as BugTrackCore from '@bugtrack/core';
import { dedupeIntegration, SDK_VERSION } from '@bugtrack/core';
import { honoIntegration } from '@bugtrack/server-utils';
import { Hono } from 'hono';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { bugtrack, type HonoCloudflareOptions } from '../../src/cloudflare/middleware';
import { LOW_QUALITY_TRANSACTION_PATTERNS } from '../../src/shared/lowQualityTransactionPatterns';
import { requestConnInfoAttributes } from '../shared/requestConnInfoAttributes';

vi.mock('@bugtrack/cloudflare', { spy: true });
vi.mock('@bugtrack/core', async () => {
  const actual = await vi.importActual('@bugtrack/core');
  return {
    ...actual,
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    applySdkMetadata: vi.fn(actual.applySdkMetadata),
  };
});

const withBugTrackMock = BugTrackCloudflare.withBugTrack as Mock;
const applySdkMetadataMock = BugTrackCore.applySdkMetadata as Mock;

describe('Hono Cloudflare Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('bugtrack middleware', () => {
    it('calls applySdkMetadata with "hono" when the options callback is invoked', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      };

      bugtrack(app, options);

      const optionsCallback = withBugTrackMock.mock.calls[0]?.[0];
      optionsCallback();

      expect(applySdkMetadataMock).toHaveBeenCalledTimes(1);
      expect(applySdkMetadataMock).toHaveBeenCalledWith(
        expect.objectContaining({ ...options, _metadata: expect.objectContaining({ optionsSetByUser: ['dsn'] }) }),
        'hono',
        ['hono', 'cloudflare'],
      );
    });

    it('calls withBugTrack with modified options', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      };

      bugtrack(app, options);

      expect(withBugTrackMock).toHaveBeenCalledTimes(1);
      expect(withBugTrackMock).toHaveBeenCalledWith(expect.any(Function), app);

      // Get the options callback and call it
      const optionsCallback = withBugTrackMock.mock.calls[0]?.[0];
      expect(optionsCallback).toBeInstanceOf(Function);

      const result = optionsCallback();

      // After applySdkMetadata is called, options should have _metadata.sdk
      expect(result.dsn).toBe('https://public@dsn.ingest.bugtrack.io/1337');
      expect(result._metadata?.sdk?.name).toBe('bugtrack.javascript.hono');
      expect(result._metadata?.sdk?.version).toBe(SDK_VERSION);
      expect(result._metadata?.sdk?.packages).toEqual([
        {
          name: 'npm:@bugtrack/hono',
          version: SDK_VERSION,
        },
        {
          name: 'npm:@bugtrack/cloudflare',
          version: SDK_VERSION,
        },
      ]);
    });

    it('preserves all user options', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        environment: 'production',
        sampleRate: 0.5,
        tracesSampleRate: 1.0,
        debug: true,
        enableOpenTelemetrySetup: true,
        rpcTracePropagationBindings: ['ORDERS'],
      } satisfies HonoCloudflareOptions;

      bugtrack(app, options);

      const optionsCallback = withBugTrackMock.mock.calls[0]?.[0];
      const result = optionsCallback();

      expect(result).toMatchObject({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        environment: 'production',
        sampleRate: 0.5,
        tracesSampleRate: 1.0,
        debug: true,
        enableOpenTelemetrySetup: true,
        rpcTracePropagationBindings: ['ORDERS'],
      });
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

    it('returns an async middleware handler', async () => {
      const app = new Hono();
      const middleware = bugtrack(app, {});

      expect(middleware.constructor.name).toBe('AsyncFunction');
    });

    describe('ignoreSpans', () => {
      it('adds universal low-quality transaction patterns to ignoreSpans', () => {
        const app = new Hono();
        bugtrack(app, { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

        const optionsCallback = withBugTrackMock.mock.calls[0]?.[0];
        const result = optionsCallback();

        expect(result.ignoreSpans).toEqual(expect.arrayContaining(LOW_QUALITY_TRANSACTION_PATTERNS));
      });

      it('preserves user-supplied ignoreSpans and appends defaults', () => {
        const app = new Hono();
        const userPattern = /^GET \/health$/;
        bugtrack(app, {
          dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
          ignoreSpans: [userPattern],
        });

        const optionsCallback = withBugTrackMock.mock.calls[0]?.[0];
        const result = optionsCallback();

        expect(result.ignoreSpans[0]).toBe(userPattern);
        expect(result.ignoreSpans).toEqual(expect.arrayContaining(LOW_QUALITY_TRANSACTION_PATTERNS));
      });
    });

    it('removes Hono from the default integrations and from the user integrations', () => {
      bugtrack(new Hono(), {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        integrations: [honoIntegration()],
      });

      const optionsCallback = withBugTrackMock.mock.calls[0]?.[0];
      const { integrations } = optionsCallback();
      const dedupe = dedupeIntegration();

      expect(integrations([dedupe, honoIntegration()])).toEqual([dedupe]);
    });

    describe('when options is a function (env callback)', () => {
      it('calls the options function with the env argument passed by withBugTrack', () => {
        type Bindings = { BUGTRACK_DSN: string };
        const app = new Hono<{ Bindings: Bindings }>();
        const mockEnv: Bindings = { BUGTRACK_DSN: 'https://public@dsn.ingest.bugtrack.io/1337' };
        const optionsFn = vi.fn((env: Bindings) => ({ dsn: env.BUGTRACK_DSN }));

        bugtrack(app, optionsFn);

        const optionsCallback = withBugTrackMock.mock.calls[0]?.[0];
        optionsCallback(mockEnv);

        expect(optionsFn).toHaveBeenCalledTimes(1);
        expect(optionsFn).toHaveBeenCalledWith(mockEnv);
      });

      it('uses the return value of the options function as configuration', () => {
        type Bindings = { BUGTRACK_DSN: string };
        const app = new Hono<{ Bindings: Bindings }>();
        const mockEnv: Bindings = { BUGTRACK_DSN: 'https://public@dsn.ingest.bugtrack.io/1337' };

        bugtrack(app, (env: Bindings) => ({ dsn: env.BUGTRACK_DSN, environment: 'production' }));

        const optionsCallback = withBugTrackMock.mock.calls[0]?.[0];
        const result = optionsCallback(mockEnv);

        expect(result.dsn).toBe('https://public@dsn.ingest.bugtrack.io/1337');
        expect(result.environment).toBe('production');
      });

      it('calls applySdkMetadata with the options object returned by the function', () => {
        type Bindings = { BUGTRACK_DSN: string };
        const app = new Hono<{ Bindings: Bindings }>();
        const mockEnv: Bindings = { BUGTRACK_DSN: 'https://public@dsn.ingest.bugtrack.io/1337' };
        const returnedOptions = { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' };
        const optionsFn = vi.fn(() => returnedOptions);

        bugtrack(app, optionsFn);

        const optionsCallback = withBugTrackMock.mock.calls[0]?.[0];
        optionsCallback(mockEnv);

        expect(applySdkMetadataMock).toHaveBeenCalledTimes(1);
        expect(applySdkMetadataMock).toHaveBeenCalledWith(
          expect.objectContaining({
            ...returnedOptions,
            _metadata: expect.objectContaining({ optionsSetByUser: ['dsn'] }),
          }),
          'hono',
          ['hono', 'cloudflare'],
        );
      });
    });
  });
});

describe('Hono Cloudflare Middleware — connection info', () => {
  it('reads the `cf-connecting-ip` header', async () => {
    const middleware = bugtrack(new Hono(), { dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });
    const headers = { 'cf-connecting-ip': '203.0.113.5' };

    const attributes = await requestConnInfoAttributes(middleware, { headers });

    expect(attributes[CLIENT_ADDRESS]).toBe('203.0.113.5');
    expect(attributes[NETWORK_PEER_ADDRESS]).toBe('203.0.113.5');
    expect(attributes).not.toHaveProperty(CLIENT_PORT);
    expect(attributes).not.toHaveProperty(NETWORK_PEER_PORT);
    expect(attributes).not.toHaveProperty(NETWORK_TYPE);
    expect(attributes).not.toHaveProperty(NETWORK_TRANSPORT);
  });
});
