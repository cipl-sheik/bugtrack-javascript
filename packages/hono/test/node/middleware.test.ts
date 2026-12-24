import {
  CLIENT_ADDRESS,
  CLIENT_PORT,
  NETWORK_PEER_ADDRESS,
  NETWORK_PEER_PORT,
  NETWORK_TRANSPORT,
  NETWORK_TYPE,
} from '@bugtrack/conventions/attributes';
import * as BugTrackCore from '@bugtrack/core';
import { Hono } from 'hono';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { bugtrack } from '../../src/node/middleware';
import { init } from '../../src/node/sdk';
import { requestConnInfoAttributes } from '../shared/requestConnInfoAttributes';

vi.mock('@bugtrack/node', () => ({
  init: vi.fn(),
}));

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
const { init: initNodeMock } = await vi.importMock<typeof import('@bugtrack/node')>('@bugtrack/node');

vi.mock('@bugtrack/core', async () => {
  const actual = await vi.importActual('@bugtrack/core');
  return {
    ...actual,
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    applySdkMetadata: vi.fn(actual.applySdkMetadata),
  };
});

const applySdkMetadataMock = BugTrackCore.applySdkMetadata as Mock;

describe('Hono Node Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('bugtrack middleware (external init)', () => {
    it('does not call init', () => {
      const app = new Hono();
      bugtrack(app);

      expect(initNodeMock).not.toHaveBeenCalled();
    });

    it('accepts Hono with custom env types without requiring a cast', () => {
      type CustomEnv = { Bindings: { DATABASE_URL: string }; Variables: { userId: string } };
      const app = new Hono<CustomEnv>();

      const middleware = bugtrack(app);

      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2);
    });

    it('returns a middleware handler function', () => {
      const app = new Hono();
      const middleware = bugtrack(app);

      expect(middleware).toBeDefined();
      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2);
    });

    it('returns an async middleware handler', () => {
      const app = new Hono();
      const middleware = bugtrack(app);

      expect(middleware.constructor.name).toBe('AsyncFunction');
    });

    it('emits a console.warn when BugTrack is not initialized', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.spyOn(BugTrackCore, 'getClient').mockReturnValue(undefined);

      const app = new Hono();
      bugtrack(app);

      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('BugTrack is not initialized'));
      consoleWarnSpy.mockRestore();
    });

    it('does not emit a warning when BugTrack is already initialized with @bugtrack/hono/node', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fakeClient = {
        getOptions: () => ({
          debug: false,
          _metadata: { sdk: { name: 'bugtrack.javascript.hono' } },
        }),
      };
      vi.spyOn(BugTrackCore, 'getClient').mockReturnValue(fakeClient as unknown as BugTrackCore.Client);

      const app = new Hono();
      bugtrack(app);

      expect(consoleWarnSpy).not.toHaveBeenCalled();
      consoleWarnSpy.mockRestore();
    });

    it('emits a console.warn when BugTrack is initialized with @bugtrack/node instead of @bugtrack/hono/node', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fakeClient = {
        getOptions: () => ({
          debug: false,
          _metadata: { sdk: { name: 'bugtrack.javascript.node' } },
        }),
      };
      vi.spyOn(BugTrackCore, 'getClient').mockReturnValue(fakeClient as unknown as BugTrackCore.Client);

      const app = new Hono();
      bugtrack(app);

      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('not initialized with `@bugtrack/hono/node`'));
      consoleWarnSpy.mockRestore();
    });

    it('emits a console.warn when BugTrack is initialized without any SDK metadata', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fakeClient = { getOptions: () => ({ debug: false }) };
      vi.spyOn(BugTrackCore, 'getClient').mockReturnValue(fakeClient as unknown as BugTrackCore.Client);

      const app = new Hono();
      bugtrack(app);

      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('not initialized with `@bugtrack/hono/node`'));
      consoleWarnSpy.mockRestore();
    });
  });

  describe('double-init guard', () => {
    it('skips re-initialization when a client already exists', () => {
      const fakeClient = { getOptions: () => ({}) };
      const getClientSpy = vi
        .spyOn(BugTrackCore, 'getClient')
        .mockReturnValue(fakeClient as unknown as BugTrackCore.Client);

      const result = init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(result).toBe(fakeClient);
      expect(initNodeMock).not.toHaveBeenCalled();

      getClientSpy.mockRestore();
    });

    it('initializes normally when no client exists yet', () => {
      const getClientSpy = vi.spyOn(BugTrackCore, 'getClient').mockReturnValue(undefined);

      init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(initNodeMock).toHaveBeenCalledTimes(1);

      getClientSpy.mockRestore();
    });
  });

  describe('bugtrack middleware without options (external init)', () => {
    it('does not call init when no options are provided', () => {
      const app = new Hono();
      bugtrack(app);

      expect(initNodeMock).not.toHaveBeenCalled();
      expect(applySdkMetadataMock).not.toHaveBeenCalled();
    });

    it('returns a middleware handler function', () => {
      const app = new Hono();
      const middleware = bugtrack(app);

      expect(middleware).toBeDefined();
      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2);
    });

    it('returns an async middleware handler', () => {
      const app = new Hono();
      const middleware = bugtrack(app);

      expect(middleware.constructor.name).toBe('AsyncFunction');
    });

    it('emits a console.warn when BugTrack is not initialized', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.spyOn(BugTrackCore, 'getClient').mockReturnValue(undefined);

      const app = new Hono();
      bugtrack(app);

      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('BugTrack is not initialized'));
      consoleWarnSpy.mockRestore();
    });

    it('does not emit a warning when BugTrack is already initialized with @bugtrack/hono/node', () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fakeClient = {
        getOptions: () => ({
          debug: false,
          _metadata: { sdk: { name: 'bugtrack.javascript.hono' } },
        }),
      };
      vi.spyOn(BugTrackCore, 'getClient').mockReturnValue(fakeClient as unknown as BugTrackCore.Client);

      const app = new Hono();
      const middleware = bugtrack(app);

      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(middleware.constructor.name).toBe('AsyncFunction');
      consoleWarnSpy.mockRestore();
    });
  });

  describe('double-init guard', () => {
    it('skips re-initialization when a client already exists', () => {
      const fakeClient = { getOptions: () => ({}) };
      const getClientSpy = vi
        .spyOn(BugTrackCore, 'getClient')
        .mockReturnValue(fakeClient as unknown as BugTrackCore.Client);

      const result = init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(result).toBe(fakeClient);
      expect(initNodeMock).not.toHaveBeenCalled();
      expect(applySdkMetadataMock).not.toHaveBeenCalled();

      getClientSpy.mockRestore();
    });

    it('initializes normally when no client exists yet', () => {
      const getClientSpy = vi.spyOn(BugTrackCore, 'getClient').mockReturnValue(undefined);

      init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

      expect(initNodeMock).toHaveBeenCalledTimes(1);

      getClientSpy.mockRestore();
    });
  });
});

describe('Hono Node Middleware — connection info', () => {
  it('reads the socket of the incoming message', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const middleware = bugtrack(new Hono());
    consoleWarnSpy.mockRestore();
    // The `env` that `@hono/node-server` passes to `app.fetch`.
    const env = { incoming: { socket: { remoteAddress: '203.0.113.5', remotePort: 54321, remoteFamily: 'IPv4' } } };

    const attributes = await requestConnInfoAttributes(middleware, { env });

    expect(attributes[CLIENT_ADDRESS]).toBe('203.0.113.5');
    expect(attributes[CLIENT_PORT]).toBe(54321);
    expect(attributes[NETWORK_PEER_ADDRESS]).toBe('203.0.113.5');
    expect(attributes[NETWORK_PEER_PORT]).toBe(54321);
    expect(attributes[NETWORK_TYPE]).toBe('ipv4');
    expect(attributes).not.toHaveProperty(NETWORK_TRANSPORT);
  });
});
