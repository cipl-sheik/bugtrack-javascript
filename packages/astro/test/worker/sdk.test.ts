import { CloudflareClient, SDK_VERSION } from '@bugtrack/cloudflare';
import { getMainCarrier } from '@bugtrack/core';
import { afterEach, describe, expect, it } from 'vitest';
import { init, setBindingsGetter } from '../../src/worker/sdk';

describe('BugTrack worker SDK', () => {
  afterEach(() => {
    getMainCarrier().__BUGTRACK__ = undefined;
    setBindingsGetter(undefined);
  });

  it('initializes a Cloudflare client with Astro metadata', () => {
    const client = init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337', cacheClient: false });

    expect(client).toBeInstanceOf(CloudflareClient);
    expect(client?.getOptions()._metadata?.sdk).toEqual({
      name: 'bugtrack.javascript.astro',
      version: SDK_VERSION,
      packages: [
        { name: 'npm:@bugtrack/astro', version: SDK_VERSION },
        { name: 'npm:@bugtrack/cloudflare', version: SDK_VERSION },
      ],
    });
  });

  it('fills options the user left unset from the bindings', () => {
    setBindingsGetter(() => ({
      BUGTRACK_DSN: 'https://binding@dsn.ingest.bugtrack.io/1',
      BUGTRACK_ENVIRONMENT: 'from-binding',
    }));

    const client = init({ environment: 'from-options', cacheClient: false });

    expect(client?.getOptions()).toMatchObject({
      dsn: 'https://binding@dsn.ingest.bugtrack.io/1',
      environment: 'from-options',
    });
  });

  it('keeps the DSN the user passed over the binding', () => {
    setBindingsGetter(() => ({ BUGTRACK_DSN: 'https://binding@dsn.ingest.bugtrack.io/1' }));

    const client = init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337', cacheClient: false });

    expect(client?.getOptions().dsn).toBe('https://public@dsn.ingest.bugtrack.io/1337');
  });
});
