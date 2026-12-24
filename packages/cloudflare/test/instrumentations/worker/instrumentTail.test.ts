// Note: These tests run the handler in Node.js, which has some differences to the cloudflare workers runtime.
// Although this is not ideal, this is the best we can do until we have a better way to test cloudflare workers.

import type { ExecutionContext, TailStream, TraceItem } from '@cloudflare/workers-types';
import type { Event } from '@bugtrack/core';
import * as BugTrackCore from '@bugtrack/core';
import { beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { CloudflareClient } from '../../../src/client';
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

function createMockTailEvent(): TraceItem[] {
  return [
    {
      event: {
        consumedEvents: [
          {
            scriptName: 'test-script',
          },
        ],
      },
      eventTimestamp: Date.now(),
      logs: [
        {
          timestamp: Date.now(),
          level: 'info',
          message: 'Test log message',
        },
      ],
      exceptions: [],
      diagnosticsChannelEvents: [],
      scriptName: 'test-script',
      outcome: 'ok',
      truncated: false,
    },
  ];
}

function addDelayedWaitUntil(context: ExecutionContext) {
  context.waitUntil(new Promise<void>(resolve => setTimeout(() => resolve())));
}

describe('instrumentTail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetSdk();
  });

  test('does not double-wrap when withBugTrack is called twice', async () => {
    const originalTail = vi.fn();
    const handler = {
      tail: originalTail,
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({ dsn: MOCK_ENV.BUGTRACK_DSN });

    const wrappedHandler1 = withBugTrack(optionsCallback, handler);
    const firstTail = wrappedHandler1.tail;

    const wrappedHandler2 = withBugTrack(optionsCallback, handler);
    const secondTail = wrappedHandler2.tail;

    expect(firstTail).toBe(secondTail);
  });

  test('executes options callback with env', async () => {
    const handler = {
      tail(_event, _env, _context) {
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({});

    const wrappedHandler = withBugTrack(optionsCallback, handler);
    await wrappedHandler.tail?.(createMockTailEvent(), MOCK_ENV, createMockExecutionContext());

    expect(optionsCallback).toHaveBeenCalledTimes(1);
    expect(optionsCallback).toHaveBeenLastCalledWith(MOCK_ENV);
  });

  test('merges options from env and callback', async () => {
    const handler = {
      tail(_event, _env, _context) {
        BugTrackCore.captureMessage('cloud_resource');
        return;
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
    await wrappedHandler.tail?.(createMockTailEvent(), MOCK_ENV, createMockExecutionContext());

    expect(bugtrackEvent.release).toBe('1.1.1');
  });

  test('flushes the event after the handler is done using the cloudflare context.waitUntil', async () => {
    const handler = {
      tail(_event, _env, _context) {
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const context = createMockExecutionContext();
    const waitUntilSpy = vi.spyOn(context, 'waitUntil');
    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
    await wrappedHandler.tail?.(createMockTailEvent(), MOCK_ENV, context);

    expect(waitUntilSpy).toHaveBeenCalledTimes(1);
    expect(waitUntilSpy).toHaveBeenLastCalledWith(expect.any(Promise));
  });

  test('creates a cloudflare client and sets it on the handler', async () => {
    const initAndBindSpy = vi.spyOn(BugTrackCore, 'initAndBind');
    const handler = {
      tail(_event, _env, _context) {
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
    await wrappedHandler.tail?.(createMockTailEvent(), MOCK_ENV, createMockExecutionContext());

    expect(initAndBindSpy).toHaveBeenCalledTimes(1);
    expect(initAndBindSpy).toHaveBeenLastCalledWith(CloudflareClient, expect.any(Object));
  });

  describe('scope instrumentation', () => {
    test('adds cloud resource context', async () => {
      const handler = {
        tail(_event, _env, _context) {
          BugTrackCore.captureMessage('cloud_resource');
          return;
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
      await wrappedHandler.tail?.(createMockTailEvent(), MOCK_ENV, createMockExecutionContext());

      expect(bugtrackEvent.contexts?.cloud_resource).toEqual({ 'cloud.provider': 'cloudflare' });
    });
  });

  describe('error instrumentation', () => {
    test('captures errors thrown by the handler', async () => {
      const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException');
      const error = new Error('test');

      expect(captureExceptionSpy).not.toHaveBeenCalled();

      const handler = {
        tail(_event, _env, _context) {
          throw error;
        },
      } satisfies ExportedHandler<typeof MOCK_ENV>;

      const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
      try {
        await wrappedHandler.tail?.(createMockTailEvent(), MOCK_ENV, createMockExecutionContext());
      } catch {
        // ignore
      }

      expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
      expect(captureExceptionSpy).toHaveBeenLastCalledWith(error, {
        mechanism: { handled: false, type: 'auto.faas.cloudflare.tail' },
      });
    });

    test('re-throws the error after capturing', async () => {
      const error = new Error('test');
      const handler = {
        tail(_event, _env, _context) {
          throw error;
        },
      } satisfies ExportedHandler<typeof MOCK_ENV>;

      const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);

      let thrownError: Error | undefined;
      try {
        await wrappedHandler.tail?.(createMockTailEvent(), MOCK_ENV, createMockExecutionContext());
      } catch (e: any) {
        thrownError = e;
      }

      expect(thrownError).toBe(error);
    });
  });

  test('flush must be called when all waitUntil are done', async () => {
    const flush = vi.spyOn(BugTrackCore.Client.prototype, 'flush');
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
      flush.mockRestore();
    });
    const handler = {
      tail(_controller, _env, _context) {
        addDelayedWaitUntil(_context);
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV_WITHOUT_DSN>;

    const wrappedHandler = withBugTrack(() => ({ cacheClient: false }), handler);
    const waits: Promise<unknown>[] = [];
    const waitUntil = vi.fn(promise => waits.push(promise));
    await wrappedHandler.tail?.(createMockTailEvent(), MOCK_ENV_WITHOUT_DSN, {
      waitUntil,
    } as unknown as ExecutionContext);
    expect(flush).not.toBeCalled();
    expect(waitUntil).toBeCalled();
    vi.advanceTimersToNextTimer().runAllTimers();
    await Promise.all(waits);
    expect(flush).toHaveBeenCalledOnce();
  });
});

describe('tail handler detection', () => {
  test('does not add tail handlers to a handler whose proxy returns functions for unknown properties', () => {
    const target = { fetch: () => new Response('ok') };
    const handler = new Proxy(target, {
      get: (t, prop) => t[prop as keyof typeof t] ?? (() => undefined),
    });

    withBugTrack(() => ({}), handler);

    expect(Object.keys(target)).toEqual(['fetch']);
  });
});

describe('instrumentTrace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetSdk();
  });

  test('creates a cloudflare client', async () => {
    const initAndBindSpy = vi.spyOn(BugTrackCore, 'initAndBind');
    const handler = {
      trace(_traces, _env, _context) {
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
    await wrappedHandler.trace?.(createMockTailEvent(), MOCK_ENV, createMockExecutionContext());

    expect(initAndBindSpy).toHaveBeenCalledTimes(1);
    expect(initAndBindSpy).toHaveBeenLastCalledWith(CloudflareClient, expect.any(Object));
  });

  test('captures and re-throws errors thrown by the handler', async () => {
    const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException');
    const error = new Error('test');
    const handler = {
      trace(_traces, _env, _context) {
        throw error;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);

    let thrownError: unknown;
    try {
      await wrappedHandler.trace?.(createMockTailEvent(), MOCK_ENV, createMockExecutionContext());
    } catch (e) {
      thrownError = e;
    }

    expect(thrownError).toBe(error);
    expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
    expect(captureExceptionSpy).toHaveBeenLastCalledWith(error, {
      mechanism: { handled: false, type: 'auto.faas.cloudflare.trace' },
    });
  });
});

describe('instrumentTailStream', () => {
  const onsetEvent = {} as TailStream.TailEvent<TailStream.Onset>;
  const outcomeEvent = {} as TailStream.TailEvent<TailStream.Outcome>;

  beforeEach(() => {
    vi.clearAllMocks();
    resetSdk();
  });

  test('captures and re-throws errors thrown by the handler', async () => {
    const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException');
    const error = new Error('test');
    const handler = {
      tailStream(_event, _env, _context) {
        throw error;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);

    let thrownError: unknown;
    try {
      await wrappedHandler.tailStream?.(onsetEvent, MOCK_ENV, createMockExecutionContext());
    } catch (e) {
      thrownError = e;
    }

    expect(thrownError).toBe(error);
    expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
    expect(captureExceptionSpy).toHaveBeenLastCalledWith(error, {
      mechanism: { handled: false, type: 'auto.faas.cloudflare.tail_stream' },
    });
  });

  test('passes events to the returned event handler with a client for each call', async () => {
    const initAndBindSpy = vi.spyOn(BugTrackCore, 'initAndBind');
    const eventHandler = vi.fn();
    const handler = {
      tailStream(_event, _env, _context) {
        return eventHandler;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    // A per-invocation client makes every instrumented call visible as its own init.
    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN, cacheClient: false }), handler);
    const returned = (await wrappedHandler.tailStream?.(
      onsetEvent,
      MOCK_ENV,
      createMockExecutionContext(),
    )) as TailStream.TailEventHandler;
    await returned(outcomeEvent);

    expect(eventHandler).toHaveBeenCalledWith(outcomeEvent);
    expect(initAndBindSpy).toHaveBeenCalledTimes(2);
  });

  test('captures and re-throws errors thrown by the returned event handler function', async () => {
    const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException');
    const error = new Error('test');
    const handler = {
      tailStream(_event, _env, _context) {
        return () => {
          throw error;
        };
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
    const returned = (await wrappedHandler.tailStream?.(
      onsetEvent,
      MOCK_ENV,
      createMockExecutionContext(),
    )) as TailStream.TailEventHandler;

    let thrownError: unknown;
    try {
      await returned(outcomeEvent);
    } catch (e) {
      thrownError = e;
    }

    expect(thrownError).toBe(error);
    expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
    expect(captureExceptionSpy).toHaveBeenLastCalledWith(error, {
      mechanism: { handled: false, type: 'auto.faas.cloudflare.tail_stream' },
    });
  });

  test('supports getters that read private fields on the returned event handler object', async () => {
    class Collector {
      #count = 0;

      get outcome(): () => number {
        return () => ++this.#count;
      }
    }

    const handler = {
      tailStream(_event, _env, _context) {
        return new Collector();
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
    const returned = (await wrappedHandler.tailStream?.(
      onsetEvent,
      MOCK_ENV,
      createMockExecutionContext(),
    )) as unknown as Collector;

    await expect(returned.outcome.call(returned)).resolves.toBe(1);
  });

  test('does not start a nested invocation when an event handler method calls another method', async () => {
    const initAndBindSpy = vi.spyOn(BugTrackCore, 'initAndBind');
    const handler = {
      tailStream(_event, _env, _context) {
        return {
          outcome(this: { helper: () => void }) {
            this.helper();
          },
          helper() {},
        };
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    // A per-invocation client makes every instrumented call visible as its own init.
    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN, cacheClient: false }), handler);
    const returned = (await wrappedHandler.tailStream?.(
      onsetEvent,
      MOCK_ENV,
      createMockExecutionContext(),
    )) as TailStream.TailEventHandlerObject;
    await returned.outcome?.(outcomeEvent);

    expect(initAndBindSpy).toHaveBeenCalledTimes(2);
  });

  test('captures and re-throws errors thrown by methods of the returned event handler object', async () => {
    const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException');
    const error = new Error('test');
    const handler = {
      tailStream(_event, _env, _context) {
        return {
          outcome() {
            throw error;
          },
        };
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
    const returned = (await wrappedHandler.tailStream?.(
      onsetEvent,
      MOCK_ENV,
      createMockExecutionContext(),
    )) as TailStream.TailEventHandlerObject;

    let thrownError: unknown;
    try {
      await returned.outcome?.(outcomeEvent);
    } catch (e) {
      thrownError = e;
    }

    expect(thrownError).toBe(error);
    expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
    expect(captureExceptionSpy).toHaveBeenLastCalledWith(error, {
      mechanism: { handled: false, type: 'auto.faas.cloudflare.tail_stream' },
    });
  });
});
