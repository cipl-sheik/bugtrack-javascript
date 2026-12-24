import type { BrowserOptions } from '@bugtrack/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTunnelRouteOption } from '../../src/client/tunnelRoute';

const DSN = 'https://11111111111111111111111111111111@o2222222.ingest.bugtrack.io/3333333';

const globalWithInjectedValues = global as typeof global & {
  _bugtrackTunnelRoute?: string;
};

beforeEach(() => {
  globalWithInjectedValues._bugtrackTunnelRoute = undefined;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('applyTunnelRouteOption()', () => {
  it('sends events to the fixed path of the `tunnelRoute`', () => {
    globalWithInjectedValues._bugtrackTunnelRoute = '/docs/monitoring';
    const options: BrowserOptions = { dsn: DSN };

    applyTunnelRouteOption(options);

    expect(options.tunnel).toEqual({ path: '/docs/monitoring' });
  });

  it('sends events to the path derived from the DSN for `tunnelRoute: true`', () => {
    globalWithInjectedValues._bugtrackTunnelRoute = 'true';
    const options: BrowserOptions = { dsn: DSN };

    applyTunnelRouteOption(options);

    expect(options.tunnel).toBe(true);
  });

  it('keeps the `tunnel` the user set', () => {
    globalWithInjectedValues._bugtrackTunnelRoute = '/monitoring';
    const options: BrowserOptions = { dsn: DSN, tunnel: 'https://tunnel.example.com' };

    applyTunnelRouteOption(options);

    expect(options.tunnel).toBe('https://tunnel.example.com');
  });

  it('does not set a `tunnel` without a `tunnelRoute`', () => {
    const options: BrowserOptions = { dsn: DSN };

    applyTunnelRouteOption(options);

    expect(options.tunnel).toBeUndefined();
  });
});
