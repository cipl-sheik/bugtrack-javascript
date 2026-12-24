// Note: These tests run the handler in Node.js, which has some differences to the cloudflare workers runtime.
// Although this is not ideal, this is the best we can do until we have a better way to test cloudflare workers.

import type { ExecutionContext, ScheduledController } from '@cloudflare/workers-types';
import type { Event, Integration, SerializedCheckIn } from '@bugtrack/core';
import * as BugTrackCore from '@bugtrack/core';
import { beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { CloudflareClient } from '../../../src/client';
import {
  instrumentWorkerEntrypoint,
  type WorkerEntrypointConstructor,
} from '../../../src/instrumentations/instrumentWorkerEntrypoint';
import { cronTriggersIntegration } from '../../../src/integrations/cronTriggers';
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

function createMockScheduledController(): ScheduledController {
  return {
    scheduledTime: 123,
    cron: '0 0 0 * * *',
    noRetry: vi.fn(),
  };
}

function addDelayedWaitUntil(context: ExecutionContext) {
  context.waitUntil(new Promise<void>(resolve => setTimeout(() => resolve())));
}

describe('instrumentScheduled', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetSdk();
  });

  test('does not double-wrap when withBugTrack is called twice', async () => {
    const originalScheduled = vi.fn();
    const handler = {
      scheduled: originalScheduled,
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({ dsn: MOCK_ENV.BUGTRACK_DSN });

    const wrappedHandler1 = withBugTrack(optionsCallback, handler);
    const firstScheduled = wrappedHandler1.scheduled;

    const wrappedHandler2 = withBugTrack(optionsCallback, handler);
    const secondScheduled = wrappedHandler2.scheduled;

    expect(firstScheduled).toBe(secondScheduled);
  });

  test('executes options callback with env', async () => {
    const handler = {
      scheduled(_controller, _env, _context) {
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const optionsCallback = vi.fn().mockReturnValue({});

    const wrappedHandler = withBugTrack(optionsCallback, handler);
    await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, createMockExecutionContext());

    expect(optionsCallback).toHaveBeenCalledTimes(1);
    expect(optionsCallback).toHaveBeenLastCalledWith(MOCK_ENV);
  });

  test('merges options from env and callback', async () => {
    const handler = {
      scheduled(_controller, _env, _context) {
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
    await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, createMockExecutionContext());

    expect(bugtrackEvent.release).toBe('1.1.1');
  });

  test('callback options take precedence over env options', async () => {
    const handler = {
      scheduled(_controller, _env, _context) {
        BugTrackCore.captureMessage('cloud_resource');
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    let bugtrackEvent: Event = {};
    const wrappedHandler = withBugTrack(
      env => ({
        dsn: env.BUGTRACK_DSN,
        release: '2.0.0',
        beforeSend(event) {
          bugtrackEvent = event;
          return null;
        },
      }),
      handler,
    );
    await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, createMockExecutionContext());

    expect(bugtrackEvent.release).toEqual('2.0.0');
  });

  test('flushes the event after the handler is done using the cloudflare context.waitUntil', async () => {
    const handler = {
      scheduled(_controller, _env, _context) {
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const context = createMockExecutionContext();
    const waitUntilSpy = vi.spyOn(context, 'waitUntil');
    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
    await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, context);

    expect(waitUntilSpy).toHaveBeenCalledTimes(1);
    expect(waitUntilSpy).toHaveBeenLastCalledWith(expect.any(Promise));
  });

  test('creates a cloudflare client and sets it on the handler', async () => {
    const initAndBindSpy = vi.spyOn(BugTrackCore, 'initAndBind');
    const handler = {
      scheduled(_controller, _env, _context) {
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV>;

    const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
    await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, createMockExecutionContext());

    expect(initAndBindSpy).toHaveBeenCalledTimes(1);
    expect(initAndBindSpy).toHaveBeenLastCalledWith(CloudflareClient, expect.any(Object));
  });

  describe('scope instrumentation', () => {
    test('adds cloud resource context', async () => {
      const handler = {
        scheduled(_controller, _env, _context) {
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
      await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, createMockExecutionContext());

      expect(bugtrackEvent.contexts?.cloud_resource).toEqual({ 'cloud.provider': 'cloudflare' });
    });
  });

  describe('error instrumentation', () => {
    test('captures errors thrown by the handler', async () => {
      const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException');
      const error = new Error('test');

      expect(captureExceptionSpy).not.toHaveBeenCalled();

      const handler = {
        scheduled(_controller, _env, _context) {
          throw error;
        },
      } satisfies ExportedHandler<typeof MOCK_ENV>;

      const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
      try {
        await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, createMockExecutionContext());
      } catch {
        // ignore
      }

      expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
      expect(captureExceptionSpy).toHaveBeenLastCalledWith(error, {
        mechanism: { handled: false, type: 'auto.faas.cloudflare.scheduled' },
      });
    });

    test('re-throws the error after capturing', async () => {
      const error = new Error('test');
      const handler = {
        scheduled(_controller, _env, _context) {
          throw error;
        },
      } satisfies ExportedHandler<typeof MOCK_ENV>;

      const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);

      let thrownError: Error | undefined;
      try {
        await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, createMockExecutionContext());
      } catch (e: any) {
        thrownError = e;
      }

      expect(thrownError).toBe(error);
    });
  });

  describe('tracing instrumentation', () => {
    test('creates a span that wraps scheduled invocation', async () => {
      const handler = {
        scheduled(_controller, _env, _context) {
          return;
        },
      } satisfies ExportedHandler<typeof MOCK_ENV>;

      let bugtrackEvent: Event = {};
      const wrappedHandler = withBugTrack(
        env => ({
          dsn: env.BUGTRACK_DSN,
          tracesSampleRate: 1,
          traceLifecycle: 'static',
          beforeSendTransaction(event) {
            bugtrackEvent = event;
            return null;
          },
        }),
        handler,
      );

      await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, createMockExecutionContext());

      expect(bugtrackEvent.transaction).toEqual('Scheduled Cron 0 0 0 * * *');
      expect(bugtrackEvent.spans).toHaveLength(0);
      expect(bugtrackEvent.contexts?.trace).toEqual({
        data: {
          'bugtrack.origin': 'auto.faas.cloudflare.scheduled',
          'bugtrack.op': 'function',
          'bugtrack.description': 'Scheduled Cron 0 0 0 * * *',
          'code.function.name': 'scheduled',
          'faas.cron': '0 0 0 * * *',
          'faas.time': expect.any(String),
          'faas.trigger': 'timer',
          'bugtrack.sample_rate': 1,
          'bugtrack.segment.name.source': 'task',
        },
        op: 'function',
        origin: 'auto.faas.cloudflare.scheduled',
        status: 'ok',
        span_id: expect.stringMatching(/[a-f0-9]{16}/),
        trace_id: expect.stringMatching(/[a-f0-9]{32}/),
      });
    });

    async function spanNameFor(traceLifecycle: 'static' | 'stream'): Promise<string | undefined> {
      let spanName: string | undefined;

      const handler = {
        scheduled(_controller, _env, _context) {
          // Read the name while the handler is in flight: the gate applies at span start.
          const activeSpan = BugTrackCore.getActiveSpan();
          spanName = activeSpan ? BugTrackCore.spanToJSON(BugTrackCore.getRootSpan(activeSpan)).name : undefined;
        },
      } satisfies ExportedHandler<typeof MOCK_ENV>;

      const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN, tracesSampleRate: 1, traceLifecycle }), handler);

      await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, createMockExecutionContext());

      return spanName;
    }

    test('keeps the cron out of the span name when span streaming is enabled', async () => {
      expect(await spanNameFor('stream')).toBe('scheduled');
    });

    test('keeps the descriptive span name when span streaming is disabled', async () => {
      expect(await spanNameFor('static')).toBe('Scheduled Cron 0 0 0 * * *');
    });

    describe('with a Cloudflare trace', () => {
      const context = {
        ...createMockExecutionContext(),
        tracing: {
          getActiveSpan: () => ({
            isTraced: true,
            spanContext: () => ({
              traceId: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
              spanId: 'b1c2d3e4f5a60718',
              traceFlags: 1,
            }),
          }),
        },
      } as unknown as ExecutionContext;

      test('continues the Cloudflare trace when tracing is not set up', async () => {
        let propagationContext: ReturnType<BugTrackCore.Scope['getPropagationContext']> | undefined;
        const handler = {
          scheduled(_arg, _env, _context) {
            propagationContext = BugTrackCore.getCurrentScope().getPropagationContext();
          },
        } satisfies ExportedHandler<typeof MOCK_ENV>;

        const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN }), handler);
        await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, context);

        expect(propagationContext?.traceId).toBe('a1b2c3d4e5f60718293a4b5c6d7e8f90');
        expect(propagationContext?.parentSpanId).toBe('b1c2d3e4f5a60718');
      });

      test('does not make the scheduled span a child of the Cloudflare span when tracing is set up', async () => {
        let rootSpan: ReturnType<typeof BugTrackCore.spanToJSON> | undefined;
        const handler = {
          scheduled(_arg, _env, _context) {
            rootSpan = BugTrackCore.spanToJSON(BugTrackCore.getRootSpan(BugTrackCore.getActiveSpan()!));
          },
        } satisfies ExportedHandler<typeof MOCK_ENV>;

        const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN, tracesSampleRate: 1 }), handler);
        await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV, context);

        expect(rootSpan?.trace_id).not.toBe('a1b2c3d4e5f60718293a4b5c6d7e8f90');
        expect(rootSpan?.parent_span_id).toBeUndefined();
      });
    });
  });

  describe('cron monitoring', () => {
    function controllerFor(cron: string): ScheduledController {
      return { scheduledTime: 123, cron, noRetry: vi.fn() };
    }

    async function runScheduled(
      integrations: Integration[],
      scheduled: ExportedHandler<typeof MOCK_ENV>['scheduled'] = () => {},
    ): Promise<void> {
      const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN, integrations }), { scheduled });
      await wrappedHandler.scheduled?.(controllerFor('30 9 * * 1-5'), MOCK_ENV, createMockExecutionContext());
    }

    test('sends no check-ins without the integration', async () => {
      const captureCheckInSpy = vi.spyOn(BugTrackCore, 'captureCheckIn');

      await runScheduled([]);

      expect(captureCheckInSpy).not.toHaveBeenCalled();
    });

    test('sends check-ins with the cron schedule with the integration', async () => {
      const captureCheckInSpy = vi.spyOn(BugTrackCore, 'captureCheckIn');

      await runScheduled([cronTriggersIntegration()]);

      expect(captureCheckInSpy).toHaveBeenCalledTimes(2);
      expect(captureCheckInSpy).toHaveBeenNthCalledWith(
        1,
        { monitorSlug: 'cron-30-9-x-x-1to5', status: 'in_progress' },
        { schedule: { type: 'crontab', value: '30 9 * * SUN-THU' } },
      );
      expect(captureCheckInSpy).toHaveBeenNthCalledWith(2, {
        monitorSlug: 'cron-30-9-x-x-1to5',
        status: 'ok',
        checkInId: expect.any(String),
        duration: expect.any(Number),
      });
    });

    test('marks the check-in as failed when the handler throws', async () => {
      const captureCheckInSpy = vi.spyOn(BugTrackCore, 'captureCheckIn');
      const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException');
      const error = new Error('test');

      await expect(
        runScheduled([cronTriggersIntegration()], () => {
          throw error;
        }),
      ).rejects.toThrow('test');

      expect(captureCheckInSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'error', duration: expect.any(Number) }),
      );
      expect(captureExceptionSpy).toHaveBeenCalledWith(error, {
        mechanism: { handled: false, type: 'auto.faas.cloudflare.scheduled' },
      });
    });

    test('marks the check-in as failed when the handler rejects', async () => {
      const captureCheckInSpy = vi.spyOn(BugTrackCore, 'captureCheckIn');

      await expect(
        runScheduled([cronTriggersIntegration()], () => Promise.reject(new Error('rejected'))),
      ).rejects.toThrow('rejected');

      expect(captureCheckInSpy).toHaveBeenCalledTimes(2);
      expect(captureCheckInSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ monitorSlug: 'cron-30-9-x-x-1to5', status: 'error' }),
      );
    });

    test('runs the handler without check-ins when the in_progress check-in throws', async () => {
      const captureCheckInSpy = vi.spyOn(BugTrackCore, 'captureCheckIn').mockImplementation(() => {
        throw new Error('check-in error');
      });
      onTestFinished(() => captureCheckInSpy.mockRestore());
      const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException');
      const scheduled = vi.fn().mockResolvedValue('result');
      const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN, integrations: [cronTriggersIntegration()] }), {
        scheduled,
      } as ExportedHandler<typeof MOCK_ENV>);

      const result = await wrappedHandler.scheduled?.(
        controllerFor('30 9 * * 1-5'),
        MOCK_ENV,
        createMockExecutionContext(),
      );

      expect(result).toBe('result');
      expect(scheduled).toHaveBeenCalledTimes(1);
      expect(captureCheckInSpy).toHaveBeenCalledTimes(1);
      expect(captureExceptionSpy).not.toHaveBeenCalled();
    });

    test('returns the handler result when the ok check-in throws', async () => {
      const captureCheckInSpy = vi
        .spyOn(BugTrackCore, 'captureCheckIn')
        .mockReturnValueOnce('check-in-id')
        .mockImplementationOnce(() => {
          throw new Error('check-in error');
        });
      onTestFinished(() => captureCheckInSpy.mockRestore());
      const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException');
      const wrappedHandler = withBugTrack(env => ({ dsn: env.BUGTRACK_DSN, integrations: [cronTriggersIntegration()] }), {
        scheduled: () => Promise.resolve('result'),
      } as unknown as ExportedHandler<typeof MOCK_ENV>);

      const result = await wrappedHandler.scheduled?.(
        controllerFor('30 9 * * 1-5'),
        MOCK_ENV,
        createMockExecutionContext(),
      );

      expect(result).toBe('result');
      expect(captureExceptionSpy).not.toHaveBeenCalled();
    });

    test('sends check-ins for the scheduled method of a WorkerEntrypoint', async () => {
      const captureCheckInSpy = vi.spyOn(BugTrackCore, 'captureCheckIn');
      const TestEntrypoint = class {
        scheduled() {}
      };
      const instrumented = instrumentWorkerEntrypoint(
        () => ({ dsn: MOCK_ENV.BUGTRACK_DSN, integrations: [cronTriggersIntegration()] }),
        TestEntrypoint as unknown as WorkerEntrypointConstructor,
      );
      const entrypoint = Reflect.construct(instrumented, [createMockExecutionContext(), MOCK_ENV]);

      await entrypoint.scheduled(controllerFor('30 9 * * 1-5'));

      expect(captureCheckInSpy).toHaveBeenCalledTimes(2);
      expect(captureCheckInSpy).toHaveBeenNthCalledWith(
        1,
        { monitorSlug: 'cron-30-9-x-x-1to5', status: 'in_progress' },
        { schedule: { type: 'crontab', value: '30 9 * * SUN-THU' } },
      );
      expect(captureCheckInSpy).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'ok' }));
    });

    test('flushes both check-ins before the invocation ends', async () => {
      const sentItemTypes: string[] = [];
      const handler = {
        scheduled() {},
      } satisfies ExportedHandler<typeof MOCK_ENV>;
      const wrappedHandler = withBugTrack(
        env => ({
          dsn: env.BUGTRACK_DSN,
          cacheClient: false,
          integrations: [cronTriggersIntegration()],
          transport: () => ({
            send: async envelope => {
              sentItemTypes.push(...envelope[1].map(([itemHeader]) => itemHeader.type));
              return {};
            },
            flush: async () => true,
          }),
        }),
        handler,
      );

      const waits: Promise<unknown>[] = [];
      await wrappedHandler.scheduled?.(controllerFor('30 9 * * 1-5'), MOCK_ENV, {
        waitUntil: vi.fn(promise => waits.push(promise)),
        passThroughOnException: vi.fn(),
      } as unknown as ExecutionContext);
      await Promise.all(waits);

      expect(sentItemTypes.filter(type => type === 'check_in')).toHaveLength(2);
    });

    test('sends the in_progress check-in of withMonitor while its callback runs', async () => {
      vi.useFakeTimers();
      onTestFinished(() => {
        vi.useRealTimers();
      });
      // Like the Cloudflare transport, this transport holds each envelope until it is drained.
      const queued: string[] = [];
      const delivered: string[] = [];
      const waits: Promise<unknown>[] = [];
      const wrappedHandler = withBugTrack(
        env => ({
          dsn: env.BUGTRACK_DSN,
          transport: () => ({
            send: async envelope => {
              for (const [itemHeader, item] of envelope[1]) {
                if (itemHeader.type === 'check_in') {
                  queued.push((item as SerializedCheckIn).status);
                }
              }
              return {};
            },
            flush: async () => {
              delivered.push(...queued.splice(0));
              return true;
            },
          }),
        }),
        {
          async scheduled() {
            await BugTrackCore.withMonitor('foo', () => new Promise(resolve => setTimeout(resolve, 5 * 60_000)), {
              schedule: { type: 'crontab', value: '30 9 * * *' },
              checkinMargin: 1,
            });
          },
        } satisfies ExportedHandler<typeof MOCK_ENV>,
      );

      const run = wrappedHandler.scheduled?.(controllerFor('30 9 * * 1-5'), MOCK_ENV, {
        waitUntil: vi.fn(promise => waits.push(promise)),
        passThroughOnException: vi.fn(),
      } as unknown as ExecutionContext);

      await vi.advanceTimersByTimeAsync(60_000);
      expect(delivered).toEqual(['in_progress']);
      expect(waits).toHaveLength(1);

      await vi.advanceTimersByTimeAsync(4 * 60_000);
      await run;
      await vi.runAllTimersAsync();
      await Promise.all(waits);
      expect(delivered).toEqual(['in_progress', 'ok']);
    });

    test('drains the transport for the in_progress check-in while the handler runs', async () => {
      const transportFlush = vi.fn(async () => true);
      let finishHandler: () => void = () => undefined;
      const wrappedHandler = withBugTrack(
        env => ({
          dsn: env.BUGTRACK_DSN,
          integrations: [cronTriggersIntegration()],
          transport: () => ({ send: async () => ({}), flush: transportFlush }),
        }),
        {
          scheduled: () =>
            new Promise<void>(resolve => {
              finishHandler = resolve;
            }),
        } satisfies ExportedHandler<typeof MOCK_ENV>,
      );

      const run = wrappedHandler.scheduled?.(controllerFor('30 9 * * 1-5'), MOCK_ENV, createMockExecutionContext());

      expect(transportFlush).toHaveBeenCalledTimes(1);

      finishHandler();
      await run;
    });
  });

  test('flush must be called when all waitUntil are done', async () => {
    const flush = vi.spyOn(BugTrackCore.Client.prototype, 'flush');
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const handler = {
      scheduled(_controller, _env, _context) {
        addDelayedWaitUntil(_context);
        return;
      },
    } satisfies ExportedHandler<typeof MOCK_ENV_WITHOUT_DSN>;

    const wrappedHandler = withBugTrack(() => ({ cacheClient: false }), handler);
    const waits: Promise<unknown>[] = [];
    const waitUntil = vi.fn(promise => waits.push(promise));
    await wrappedHandler.scheduled?.(createMockScheduledController(), MOCK_ENV_WITHOUT_DSN, {
      waitUntil,
    } as unknown as ExecutionContext);
    expect(flush).not.toBeCalled();
    expect(waitUntil).toBeCalled();
    vi.advanceTimersToNextTimer().runAllTimers();
    await Promise.all(waits);
    expect(flush).toHaveBeenCalledOnce();
  });
});
