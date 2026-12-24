import type { Client } from '@bugtrack/core';
import { getCurrentScope, getTunnelPath, makeDsn } from '@bugtrack/core';
import { resetTunnelDefaults, serveTunnelIntegration } from '@bugtrack/core/server';
import { afterEach, describe, expect, it } from 'vitest';
import { setTunnelRoute } from '../../src/server/tunnelRoute';

const DSN = 'https://public@o1.ingest.bugtrack.io/1337';

/** Sets a client, with `serveTunnelIntegration` set up when `managedTunnel` is given. */
function setClient(managedTunnel: object | undefined): void {
  const options = { dsn: DSN, ignoreSpans: [] };
  const client = { getDsn: () => makeDsn(DSN), getOptions: () => options } as unknown as Client;
  getCurrentScope().setClient(client);
  if (managedTunnel) {
    serveTunnelIntegration(managedTunnel).setup!(client);
  }
}

describe('setTunnelRoute', () => {
  afterEach(() => {
    getCurrentScope().setClient(undefined);
    resetTunnelDefaults();
  });

  it('enables `tunnelRoute` on the client like `serveTunnelIntegration` would, dropping its spans from the start', () => {
    setClient(undefined);
    const options = getCurrentScope().getClient()!.getOptions();

    setTunnelRoute({});

    expect(options._managedTunnel).toEqual({});
    expect(
      (options.ignoreSpans![0] as { attributes: { 'url.path': RegExp } }).attributes['url.path'].test(
        getTunnelPath(DSN)!,
      ),
    ).toBe(true);
  });
});
