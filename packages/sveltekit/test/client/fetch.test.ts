/**
 * @vitest-environment jsdom
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { getCurrentScope, init } from '../../src/client/index';

describe('instruments fetch', () => {
  beforeEach(() => {
    getCurrentScope().setClient(undefined);

    // For the happy path, we can assume that both fetch and the fetch proxy are set
    // We test the edge cases in the other tests below

    // @ts-expect-error this fine just for the test
    globalThis.fetch = () => Promise.resolve('fetch');

    globalThis._bugtrackFetchProxy = () => Promise.resolve('_bugtrackFetchProxy');
    // small hack to make `supportsNativeFetch` return true
    globalThis._bugtrackFetchProxy.toString = () => 'function fetch() { [native code] }';
  });

  it('correctly swaps and instruments window._bugtrackFetchProxy', async () => {
    // We expect init to swap window.fetch with our fetch proxy so that the proxy is instrumented
    init({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      tracesSampleRate: 1,
    });

    // fetch proxy was instrumented
    expect(globalThis._bugtrackFetchProxy['__bugtrack_original__']).toBeDefined();

    // in the end, fetch and fetch proxy were restored correctly
    expect(await globalThis.fetch('')).toEqual('fetch');
    expect(await globalThis._bugtrackFetchProxy()).toEqual('_bugtrackFetchProxy');
  });

  it("doesn't swap fetch if the fetch proxy doesn't exist", async () => {
    delete globalThis._bugtrackFetchProxy;

    init({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      tracesSampleRate: 1,
    });

    expect(await globalThis.fetch('')).toEqual('fetch');
    expect(globalThis._bugtrackFetchProxy).toBeUndefined();
  });

  it("doesn't swap fetch if global fetch doesn't exist", async () => {
    // @ts-expect-error this fine just for the test
    delete globalThis.fetch;

    init({
      dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      tracesSampleRate: 1,
    });

    expect(await globalThis._bugtrackFetchProxy()).toEqual('_bugtrackFetchProxy');
    expect(globalThis._bugtrackFetchProxy['__bugtrack_original__']).toBeUndefined();
  });
});
