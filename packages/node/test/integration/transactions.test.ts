import { BUGTRACK_SEGMENT_NAME_SOURCE, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { context, trace, TraceFlags } from '@opentelemetry/api';
import type { ErrorEvent, TransactionEvent } from '@bugtrack/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as BugTrack from '../../src';
import { cleanupOtel, mockSdkInit } from '../helpers/mockSdkInit';

describe('Integration | Transactions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    cleanupOtel();
  });

  it('correctly creates transaction & spans', async () => {
    const transactions: TransactionEvent[] = [];
    const beforeSendTransaction = vi.fn(event => {
      transactions.push(event);
      return null;
    });

    mockSdkInit({
      tracesSampleRate: 1,
      beforeSendTransaction,
      release: '8.0.0',
      enableOpenTelemetrySetup: true,
    });

    const client = BugTrack.getClient()!;

    BugTrack.addBreadcrumb({ message: 'test breadcrumb 1', timestamp: 123456 });
    BugTrack.setTag('outer.tag', 'test value');

    BugTrack.startSpan(
      {
        op: 'test op',
        name: 'test name',
        attributes: {
          [BUGTRACK_SEGMENT_NAME_SOURCE]: 'task',
          [BUGTRACK_ORIGIN]: 'auto.test',
        },
      },
      span => {
        BugTrack.addBreadcrumb({ message: 'test breadcrumb 2', timestamp: 123456 });

        span.setAttributes({
          'test.outer': 'test value',
        });

        const subSpan = BugTrack.startInactiveSpan({ name: 'inner span 1' });
        subSpan.end();

        BugTrack.setTag('test.tag', 'test value');

        BugTrack.startSpan({ name: 'inner span 2' }, innerSpan => {
          BugTrack.addBreadcrumb({ message: 'test breadcrumb 3', timestamp: 123456 });

          innerSpan.setAttributes({
            'test.inner': 'test value',
          });
        });
      },
    );

    await client.flush();

    expect(transactions).toHaveLength(1);
    const transaction = transactions[0]!;

    expect(transaction.breadcrumbs).toEqual([
      { message: 'test breadcrumb 1', timestamp: 123456 },
      { message: 'test breadcrumb 2', timestamp: 123456 },
      { message: 'test breadcrumb 3', timestamp: 123456 },
    ]);

    expect(transaction.contexts?.trace).toEqual({
      data: {
        'bugtrack.op': 'test op',
        'bugtrack.origin': 'auto.test',
        'bugtrack.segment.name.source': 'task',
        'bugtrack.sample_rate': 1,
        'test.outer': 'test value',
      },
      op: 'test op',
      span_id: expect.stringMatching(/[a-f0-9]{16}/),
      status: 'ok',
      trace_id: expect.stringMatching(/[a-f0-9]{32}/),
      origin: 'auto.test',
    });

    // The sample rate is carried by the dynamic sampling context (asserted below). The
    // `BugTrackTracerProvider` builds transactions via core's span capture, which does not write the
    // (unused) `sdkProcessingMetadata.sampleRate` field the OpenTelemetry SDK exporter does.
    expect(transaction.sdkProcessingMetadata?.dynamicSamplingContext).toEqual({
      environment: 'production',
      public_key: expect.any(String),
      sample_rate: '1',
      sampled: 'true',
      release: '8.0.0',
      trace_id: expect.stringMatching(/[a-f0-9]{32}/),
      transaction: 'test name',
      sample_rand: expect.any(String),
    });

    expect(transaction.environment).toEqual('production');
    expect(transaction.event_id).toEqual(expect.any(String));
    expect(transaction.start_timestamp).toEqual(expect.any(Number));
    expect(transaction.timestamp).toEqual(expect.any(Number));
    expect(transaction.transaction).toEqual('test name');

    expect(transaction.tags).toEqual({
      'outer.tag': 'test value',
      'test.tag': 'test value',
    });
    expect(transaction.transaction_info).toEqual({ source: 'task' });
    expect(transaction.type).toEqual('transaction');

    expect(transaction.spans).toHaveLength(2);
    const spans = transaction.spans || [];

    // note: Currently, spans do not have any context/span added to them
    // This is the same behavior as for the "regular" SDKs
    expect(spans).toEqual([
      {
        data: {
          'bugtrack.origin': 'manual',
        },
        description: 'inner span 1',
        origin: 'manual',
        parent_span_id: expect.stringMatching(/[a-f0-9]{16}/),
        span_id: expect.stringMatching(/[a-f0-9]{16}/),
        start_timestamp: expect.any(Number),
        status: 'ok',
        timestamp: expect.any(Number),
        trace_id: expect.stringMatching(/[a-f0-9]{32}/),
      },
      {
        data: {
          'test.inner': 'test value',
          'bugtrack.origin': 'manual',
        },
        description: 'inner span 2',
        origin: 'manual',
        parent_span_id: expect.stringMatching(/[a-f0-9]{16}/),
        span_id: expect.stringMatching(/[a-f0-9]{16}/),
        start_timestamp: expect.any(Number),
        status: 'ok',
        timestamp: expect.any(Number),
        trace_id: expect.stringMatching(/[a-f0-9]{32}/),
      },
    ]);
  });

  it('correctly creates concurrent transaction & spans', async () => {
    const beforeSendTransaction = vi.fn(() => null);

    mockSdkInit({ tracesSampleRate: 1, beforeSendTransaction });

    const client = BugTrack.getClient()!;

    BugTrack.addBreadcrumb({ message: 'test breadcrumb 1', timestamp: 123456 });

    BugTrack.withIsolationScope(() => {
      BugTrack.startSpan(
        {
          op: 'test op',
          name: 'test name',
          attributes: {
            [BUGTRACK_SEGMENT_NAME_SOURCE]: 'task',
            [BUGTRACK_ORIGIN]: 'auto.test',
          },
        },
        span => {
          BugTrack.addBreadcrumb({ message: 'test breadcrumb 2', timestamp: 123456 });

          span.setAttributes({
            'test.outer': 'test value',
          });

          const subSpan = BugTrack.startInactiveSpan({ name: 'inner span 1' });
          subSpan.end();

          BugTrack.setTag('test.tag', 'test value');

          BugTrack.startSpan({ name: 'inner span 2' }, innerSpan => {
            BugTrack.addBreadcrumb({ message: 'test breadcrumb 3', timestamp: 123456 });

            innerSpan.setAttributes({
              'test.inner': 'test value',
            });
          });
        },
      );
    });

    BugTrack.withIsolationScope(() => {
      BugTrack.startSpan({ op: 'test op b', name: 'test name b' }, span => {
        BugTrack.addBreadcrumb({ message: 'test breadcrumb 2b', timestamp: 123456 });

        span.setAttributes({
          'test.outer': 'test value b',
        });

        const subSpan = BugTrack.startInactiveSpan({ name: 'inner span 1b' });
        subSpan.end();

        BugTrack.setTag('test.tag', 'test value b');

        BugTrack.startSpan({ name: 'inner span 2b' }, innerSpan => {
          BugTrack.addBreadcrumb({ message: 'test breadcrumb 3b', timestamp: 123456 });

          innerSpan.setAttributes({
            'test.inner': 'test value b',
          });
        });
      });
    });

    await client.flush();

    expect(beforeSendTransaction).toHaveBeenCalledTimes(2);
    expect(beforeSendTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        breadcrumbs: [
          { message: 'test breadcrumb 1', timestamp: 123456 },
          { message: 'test breadcrumb 2', timestamp: 123456 },
          { message: 'test breadcrumb 3', timestamp: 123456 },
        ],
        contexts: expect.objectContaining({
          trace: {
            data: {
              'bugtrack.op': 'test op',
              'bugtrack.origin': 'auto.test',
              'bugtrack.segment.name.source': 'task',
              'test.outer': 'test value',
              'bugtrack.sample_rate': 1,
            },
            op: 'test op',
            span_id: expect.stringMatching(/[a-f0-9]{16}/),
            status: 'ok',
            trace_id: expect.stringMatching(/[a-f0-9]{32}/),
            origin: 'auto.test',
          },
        }),
        spans: [expect.any(Object), expect.any(Object)],
        start_timestamp: expect.any(Number),
        tags: {
          'test.tag': 'test value',
        },
        timestamp: expect.any(Number),
        transaction: 'test name',
        transaction_info: { source: 'task' },
        type: 'transaction',
      }),
      {
        event_id: expect.any(String),
      },
    );

    expect(beforeSendTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        breadcrumbs: [
          { message: 'test breadcrumb 1', timestamp: 123456 },
          { message: 'test breadcrumb 2b', timestamp: 123456 },
          { message: 'test breadcrumb 3b', timestamp: 123456 },
        ],
        contexts: expect.objectContaining({
          trace: {
            data: {
              'bugtrack.op': 'test op b',
              'bugtrack.origin': 'manual',
              'bugtrack.segment.name.source': 'custom',
              'test.outer': 'test value b',
              'bugtrack.sample_rate': 1,
            },
            op: 'test op b',
            span_id: expect.stringMatching(/[a-f0-9]{16}/),
            status: 'ok',
            trace_id: expect.stringMatching(/[a-f0-9]{32}/),
            origin: 'manual',
          },
        }),
        spans: [expect.any(Object), expect.any(Object)],
        start_timestamp: expect.any(Number),
        tags: {
          'test.tag': 'test value b',
        },
        timestamp: expect.any(Number),
        transaction: 'test name b',
        transaction_info: { source: 'custom' },
        type: 'transaction',
      }),
      {
        event_id: expect.any(String),
      },
    );
  });

  it('correctly creates concurrent transaction & spans when using native OTEL tracer', async () => {
    const beforeSendTransaction = vi.fn(() => null);

    mockSdkInit({ tracesSampleRate: 1, beforeSendTransaction, enableOpenTelemetrySetup: true });

    const client = BugTrack.getClient<BugTrack.NodeClient>();

    BugTrack.addBreadcrumb({ message: 'test breadcrumb 1', timestamp: 123456 });

    BugTrack.withIsolationScope(() => {
      client?.tracer.startActiveSpan('test name', span => {
        BugTrack.addBreadcrumb({ message: 'test breadcrumb 2', timestamp: 123456 });

        span.setAttributes({
          'test.outer': 'test value',
        });

        const subSpan = BugTrack.startInactiveSpan({ name: 'inner span 1' });
        subSpan.end();

        BugTrack.setTag('test.tag', 'test value');

        client.tracer.startActiveSpan('inner span 2', innerSpan => {
          BugTrack.addBreadcrumb({ message: 'test breadcrumb 3', timestamp: 123456 });

          innerSpan.setAttributes({
            'test.inner': 'test value',
          });

          innerSpan.end();
        });

        span.end();
      });
    });

    BugTrack.withIsolationScope(() => {
      client?.tracer.startActiveSpan('test name b', span => {
        BugTrack.addBreadcrumb({ message: 'test breadcrumb 2b', timestamp: 123456 });

        span.setAttributes({
          'test.outer': 'test value b',
        });

        const subSpan = BugTrack.startInactiveSpan({ name: 'inner span 1b' });
        subSpan.end();

        BugTrack.setTag('test.tag', 'test value b');

        client.tracer.startActiveSpan('inner span 2b', innerSpan => {
          BugTrack.addBreadcrumb({ message: 'test breadcrumb 3b', timestamp: 123456 });

          innerSpan.setAttributes({
            'test.inner': 'test value b',
          });

          innerSpan.end();
        });

        span.end();
      });
    });

    await client?.flush();

    expect(beforeSendTransaction).toHaveBeenCalledTimes(2);
    expect(beforeSendTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        breadcrumbs: [
          { message: 'test breadcrumb 1', timestamp: 123456 },
          { message: 'test breadcrumb 2', timestamp: 123456 },
          { message: 'test breadcrumb 3', timestamp: 123456 },
        ],
        contexts: expect.objectContaining({
          trace: {
            data: {
              'bugtrack.origin': 'manual',
              'bugtrack.segment.name.source': 'custom',
              'test.outer': 'test value',
              'bugtrack.sample_rate': 1,
            },
            span_id: expect.stringMatching(/[a-f0-9]{16}/),
            status: 'ok',
            trace_id: expect.stringMatching(/[a-f0-9]{32}/),
            origin: 'manual',
          },
        }),
        spans: [expect.any(Object), expect.any(Object)],
        start_timestamp: expect.any(Number),
        tags: {
          'test.tag': 'test value',
        },
        timestamp: expect.any(Number),
        transaction: 'test name',
        type: 'transaction',
      }),
      {
        event_id: expect.any(String),
      },
    );

    expect(beforeSendTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        breadcrumbs: [
          { message: 'test breadcrumb 1', timestamp: 123456 },
          { message: 'test breadcrumb 2b', timestamp: 123456 },
          { message: 'test breadcrumb 3b', timestamp: 123456 },
        ],
        contexts: expect.objectContaining({
          trace: {
            data: {
              'bugtrack.origin': 'manual',
              'bugtrack.segment.name.source': 'custom',
              'test.outer': 'test value b',
              'bugtrack.sample_rate': 1,
            },
            span_id: expect.stringMatching(/[a-f0-9]{16}/),
            status: 'ok',
            trace_id: expect.stringMatching(/[a-f0-9]{32}/),
            origin: 'manual',
          },
        }),
        spans: [expect.any(Object), expect.any(Object)],
        start_timestamp: expect.any(Number),
        tags: {
          'test.tag': 'test value b',
        },
        timestamp: expect.any(Number),
        transaction: 'test name b',
        type: 'transaction',
      }),
      {
        event_id: expect.any(String),
      },
    );
  });

  it('correctly creates transaction & spans with a trace header data', async () => {
    const beforeSendTransaction = vi.fn(() => null);

    const traceId = 'd4cda95b652f4a1592b449d5929fda1b';
    const parentSpanId = '6e0c63257de34c92';

    const spanContext = {
      traceId,
      spanId: parentSpanId,
      sampled: true,
      isRemote: true,
      traceFlags: TraceFlags.SAMPLED,
    };

    mockSdkInit({ tracesSampleRate: 1, beforeSendTransaction, enableOpenTelemetrySetup: true });

    const client = BugTrack.getClient()!;

    // We simulate the correct context we'd normally get from the BugTrackPropagator
    context.with(trace.setSpanContext(context.active(), spanContext), () => {
      BugTrack.startSpan(
        {
          op: 'test op',
          name: 'test name',
          attributes: {
            [BUGTRACK_SEGMENT_NAME_SOURCE]: 'task',
            [BUGTRACK_ORIGIN]: 'auto.test',
          },
        },
        () => {
          const subSpan = BugTrack.startInactiveSpan({ name: 'inner span 1' });
          subSpan.end();

          BugTrack.startSpan({ name: 'inner span 2' }, () => {});
        },
      );
    });

    await client.flush();

    expect(beforeSendTransaction).toHaveBeenCalledTimes(1);
    expect(beforeSendTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        contexts: expect.objectContaining({
          trace: {
            data: {
              'bugtrack.op': 'test op',
              'bugtrack.origin': 'auto.test',
              'bugtrack.segment.name.source': 'task',
            },
            op: 'test op',
            span_id: expect.stringMatching(/[a-f0-9]{16}/),
            parent_span_id: parentSpanId,
            status: 'ok',
            trace_id: traceId,
            origin: 'auto.test',
          },
        }),
        // spans are circular (they have a reference to the transaction), which leads to jest choking on this
        // instead we compare them in detail below
        spans: [expect.any(Object), expect.any(Object)],
        start_timestamp: expect.any(Number),
        timestamp: expect.any(Number),
        transaction: 'test name',
        transaction_info: { source: 'task' },
        type: 'transaction',
      }),
      {
        event_id: expect.any(String),
      },
    );

    // Checking the spans here, as they are circular to the transaction...
    const runArgs = beforeSendTransaction.mock.calls[0] as unknown as [TransactionEvent, unknown];
    const spans = runArgs[0].spans || [];

    // note: Currently, spans do not have any context/span added to them
    // This is the same behavior as for the "regular" SDKs
    expect(spans).toEqual([
      {
        data: {
          'bugtrack.origin': 'manual',
        },
        description: 'inner span 1',
        origin: 'manual',
        parent_span_id: expect.stringMatching(/[a-f0-9]{16}/),
        span_id: expect.stringMatching(/[a-f0-9]{16}/),
        start_timestamp: expect.any(Number),
        status: 'ok',
        timestamp: expect.any(Number),
        trace_id: traceId,
      },
      {
        data: {
          'bugtrack.origin': 'manual',
        },
        description: 'inner span 2',
        origin: 'manual',
        parent_span_id: expect.stringMatching(/[a-f0-9]{16}/),
        span_id: expect.stringMatching(/[a-f0-9]{16}/),
        start_timestamp: expect.any(Number),
        status: 'ok',
        timestamp: expect.any(Number),
        trace_id: traceId,
      },
    ]);
  });

  it('withMonitor should use the same traces for each monitor', async () => {
    const sendEvents: ErrorEvent[] = [];
    const transactionEvents: TransactionEvent[] = [];
    const beforeSendTransaction = vi.fn((event: TransactionEvent) => {
      transactionEvents.push(event);
      return null;
    });
    const beforeSend = vi.fn((event: ErrorEvent) => {
      sendEvents.push(event);
      return null;
    });

    mockSdkInit({
      tracesSampleRate: 1,
      beforeSendTransaction,
      beforeSend,
      debug: true,
    });

    const client = BugTrack.getClient();
    const errorMessage = 'Error outside withMonitor';

    BugTrack.startSpan({ name: 'span outside error' }, () => {
      BugTrack.withMonitor('cron-job-1', () => BugTrack.startSpan({ name: 'inner span 1' }, () => undefined));

      try {
        throw new Error(errorMessage);
      } catch (e) {
        BugTrack.startSpan({ name: 'span inside error' }, () => undefined);
        BugTrack.captureException(e);
      }

      BugTrack.withMonitor('cron-job-2', () => {
        BugTrack.startSpan({ name: 'inner span 2' }, () => undefined);
      });
    });

    await client?.flush();

    const transactionTraceId = transactionEvents[0]?.contexts?.trace?.trace_id;
    const errorTraceId = sendEvents[0]?.contexts?.trace?.trace_id;

    expect(beforeSendTransaction).toHaveBeenCalledTimes(1);
    expect(beforeSend).toHaveBeenCalledTimes(1);
    expect(transactionEvents).toHaveLength(1);
    expect(transactionTraceId).toBe(errorTraceId);
    const spans = transactionEvents[0]?.spans || [];

    expect(spans).toHaveLength(3);
    expect(spans).toContainEqual(expect.objectContaining({ description: 'inner span 1' }));
    expect(spans).toContainEqual(expect.objectContaining({ description: 'span inside error' }));
    expect(spans).toContainEqual(expect.objectContaining({ description: 'inner span 2' }));
    expect(sendEvents).toMatchObject([
      {
        exception: {
          values: [{ value: errorMessage }],
        },
      },
    ]);
  });
});
