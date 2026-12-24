// Note: These tests run the handler in Node.js, which has some differences to the cloudflare workers runtime.
// Although this is not ideal, this is the best we can do until we have a better way to test cloudflare workers.

import type { ExecutionContext } from '@cloudflare/workers-types';
import type { Event } from '@bugtrack/core';
import * as BugTrackCore from '@bugtrack/core';
import { beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { withBugTrack } from '../../../src/withBugTrack';
import { resetSdk } from '../../testUtils';

const MOCK_ENV = {
  BUGTRACK_DSN: 'https://public@dsn.ingest.bugtrack.io/1337',
  BUGTRACK_RELEASE: '1.1.1',
};

const MOCK_ENV_WITHOUT_DSN = {
  BUGTRACK_RELEASE: '1.1.1',
};

function createMockExecutionContext(): ExecutionContext {
  return {
    waitUntil: vi.fn(),
    passThroughOnException: vi.fn(),
  };
}

function addDelayedWaitUntil(context: ExecutionContext) {
  context.waitUntil(new Promise<void>(resolve => setTimeout(() => resolve())));
}

describe('instrumentFetch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetSdk();
  });

  test('does not double-wrap when withBugTrack is called twice', async () => {
    const originalFetch = vi.fn().mockReturnValue(new Response('test'));
    const handler = {
      fetch: originalFetch,
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({ dsn: MOCK_ENV.BUGTRACK_DSN });

    // First call instruments the handler
    const wrappedHandler1 = withBugTrack(optionsCallback, handler);
    const firstFetch = wrappedHandler1.fetch;

    // Second call should reuse the instrumented version
    const wrappedHandler2 = withBugTrack(optionsCallback, handler);
    const secondFetch = wrappedHandler2.fetch;

    expect(firstFetch).toBe(secondFetch);
  });

  test('executes options callback with env', async () => {
    const handler = {
      fetch(_request, _env, _context) {
        return new Response('test');
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({});

    const wrappedHandler = withBugTrack(optionsCallback, handler);
    await wrappedHandler.fetch?.(new Request('https://example.com'), MOCK_ENV, createMockExecutionContext());

    expect(optionsCallback).toHaveBeenCalledTimes(1);
    expect(optionsCallback).toHaveBeenLastCalledWith(MOCK_ENV);
  });

  test('passes through the handler response', async () => {
    const response = new Response('test');
    const handler = {
      async fetch(_request, _env, _context) {
        return response;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
    const result = await wrappedHandler.fetch?.(
      new Request('https://example.com'),
      MOCK_ENV,
      createMockExecutionContext(),
    );

    expect(result?.status).toBe(response.status);
    if (result) {
      expect(await result.text()).toBe('test');
    }
  });

  test('merges options from env and callback', async () => {
    const handler = {
      fetch(_request, _env, _context) {
        throw new Error('test');
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    let bugtrackEvent: Event = {};

    const wrappedHandler = withBugTrack(
      env => ({
        dsn: env.BUGTRACK_DSN,
        beforeSend(event) {
          bugtrackEvent = event;
          return null;
        },
      }),
      handler,
    );

    try {
      await wrappedHandler.fetch?.(new Request('https://example.com'), MOCK_ENV, createMockExecutionContext());
    } catch {
      // ignore
    }

    expect(bugtrackEvent.release).toEqual('1.1.1');
  });

  test('flush must be called when all waitUntil are done', async () => {
    const flush = vi.spyOn(BugTrackCore.Client.prototype, 'flush');
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const handler = {
      fetch(_request, _env, _context) {
        addDelayedWaitUntil(_context);
        return new Response('test');
      },
    } satisfies ExportedHandler<typeof MOCK_ENV_WITHOUT_DSN>;

    const wrappedHandler = withBugTrack(() => ({ cacheClient: false }), handler);
    const waits: Promise<unknown>[] = [];
    const waitUntil = vi.fn(promise => waits.push(promise));
    await wrappedHandler
      .fetch?.(new Request('https://example.com'), MOCK_ENV_WITHOUT_DSN, {
        waitUntil,
      } as unknown as ExecutionContext)
      .then(response => response.text());
    expect(flush).not.toBeCalled();
    expect(waitUntil).toBeCalled();
    vi.advanceTimersToNextTimer().runAllTimers();
    await Promise.all(waits);
    expect(flush).toHaveBeenCalledOnce();
  });

  test('OPTIONS requests bypass SDK instrumentation', async () => {
    const originalFetch = vi.fn().mockReturnValue(new Response('options response'));
    const handler = {
      fetch: originalFetch,
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({ dsn: MOCK_ENV.BUGTRACK_DSN });

    const wrappedHandler = withBugTrack(optionsCallback, handler);
    const result = await wrappedHandler.fetch?.(
      new Request('https://example.com', { method: 'OPTIONS' }),
      MOCK_ENV,
      createMockExecutionContext(),
    );

    expect(originalFetch).toHaveBeenCalledTimes(1);
    expect(optionsCallback).not.toHaveBeenCalled();
    expect(result?.status).toBe(200);
    if (result) {
      expect(await result.text()).toBe('options response');
    }
  });

  test('HEAD requests bypass SDK instrumentation', async () => {
    const originalFetch = vi.fn().mockReturnValue(new Response('head response'));
    const handler = {
      fetch: originalFetch,
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({ dsn: MOCK_ENV.BUGTRACK_DSN });

    const wrappedHandler = withBugTrack(optionsCallback, handler);
    const result = await wrappedHandler.fetch?.(
      new Request('https://example.com', { method: 'HEAD' }),
      MOCK_ENV,
      createMockExecutionContext(),
    );

    expect(originalFetch).toHaveBeenCalledTimes(1);
    expect(optionsCallback).not.toHaveBeenCalled();
    expect(result?.status).toBe(200);
  });

  test('GET requests are instrumented', async () => {
    const originalFetch = vi.fn().mockReturnValue(new Response('get response'));
    const handler = {
      fetch: originalFetch,
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({ dsn: MOCK_ENV.BUGTRACK_DSN });

    const wrappedHandler = withBugTrack(optionsCallback, handler);
    await wrappedHandler.fetch?.(
      new Request('https://example.com', { method: 'GET' }),
      MOCK_ENV,
      createMockExecutionContext(),
    );

    expect(originalFetch).toHaveBeenCalledTimes(1);
    expect(optionsCallback).toHaveBeenCalledTimes(1);
  });

  test('POST requests are instrumented', async () => {
    const originalFetch = vi.fn().mockReturnValue(new Response('post response'));
    const handler = {
      fetch: originalFetch,
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({ dsn: MOCK_ENV.BUGTRACK_DSN });

    const wrappedHandler = withBugTrack(optionsCallback, handler);
    await wrappedHandler.fetch?.(
      new Request('https://example.com', { method: 'POST' }),
      MOCK_ENV,
      createMockExecutionContext(),
    );

    expect(originalFetch).toHaveBeenCalledTimes(1);
    expect(optionsCallback).toHaveBeenCalledTimes(1);
  });
});
