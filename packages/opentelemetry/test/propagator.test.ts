import { context, defaultTextMapGetter, defaultTextMapSetter, ROOT_CONTEXT, trace } from '@opentelemetry/api';
import { suppressTracing, withScope } from '@bugtrack/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { BUGTRACK_BAGGAGE_HEADER, BUGTRACK_TRACE_HEADER } from '../src/constants';
import { BugTrackPropagator } from '../src/propagator';
import { mockSdkInit } from './helpers/mockSdkInit';

const TRACE_ID = 'd4cda95b652f4a1592b449d5929fda1b';
const PARENT_SPAN_ID = '6e0c63257de34c93';

describe('BugTrackPropagator', () => {
  const propagator = new BugTrackPropagator();

  beforeEach(() => {
    mockSdkInit({
      environment: 'production',
      release: '1.0.0',
      tracesSampleRate: 1,
      dsn: 'https://abc@domain/123',
    });
  });

  it('returns fields set', () => {
    expect(propagator.fields()).toEqual([BUGTRACK_TRACE_HEADER, BUGTRACK_BAGGAGE_HEADER, 'traceparent']);
  });

  describe('inject', () => {
    it('injects bugtrack-trace and baggage from the scope propagation context', () => {
      const carrier: Record<string, unknown> = {};

      withScope(scope => {
        scope.setPropagationContext({
          traceId: TRACE_ID,
          parentSpanId: PARENT_SPAN_ID,
          sampled: true,
          sampleRand: 0.42,
        });

        propagator.inject(context.active(), carrier, defaultTextMapSetter);
      });

      expect(carrier[BUGTRACK_TRACE_HEADER]).toMatch(new RegExp(`^${TRACE_ID}-[a-f0-9]{16}-1$`));
      expect(carrier[BUGTRACK_BAGGAGE_HEADER]).toContain(`bugtrack-trace_id=${TRACE_ID}`);
      expect(carrier[BUGTRACK_BAGGAGE_HEADER]).toContain('bugtrack-environment=production');
    });

    it('injects the trace data of an active span', () => {
      const carrier: Record<string, unknown> = {};

      const spanContext = {
        traceId: TRACE_ID,
        spanId: '6e0c63257de34c92',
        traceFlags: 1,
      };
      const ctx = trace.setSpanContext(ROOT_CONTEXT, spanContext);

      context.with(ctx, () => {
        propagator.inject(context.active(), carrier, defaultTextMapSetter);
      });

      expect(carrier[BUGTRACK_TRACE_HEADER]).toBe(`${TRACE_ID}-6e0c63257de34c92-1`);
    });

    it('does not inject anything when tracing is suppressed', () => {
      const carrier: Record<string, unknown> = {};

      const spanContext = {
        traceId: TRACE_ID,
        spanId: '6e0c63257de34c92',
        traceFlags: 1,
      };
      const ctx = trace.setSpanContext(ROOT_CONTEXT, spanContext);

      suppressTracing(() => {
        context.with(ctx, () => {
          propagator.inject(context.active(), carrier, defaultTextMapSetter);
        });
      });

      expect(carrier[BUGTRACK_TRACE_HEADER]).toBeUndefined();
      expect(carrier[BUGTRACK_BAGGAGE_HEADER]).toBeUndefined();
    });
  });

  describe('extract', () => {
    it('continues an incoming trace as a remote active span', () => {
      const carrier = {
        [BUGTRACK_TRACE_HEADER]: `${TRACE_ID}-${PARENT_SPAN_ID}-1`,
        [BUGTRACK_BAGGAGE_HEADER]: 'bugtrack-environment=production,bugtrack-public_key=abc',
      };

      const extractedContext = propagator.extract(context.active(), carrier, defaultTextMapGetter);

      const spanContext = trace.getSpanContext(extractedContext);
      expect(spanContext?.traceId).toBe(TRACE_ID);
      expect(spanContext?.spanId).toBe(PARENT_SPAN_ID);
      expect(spanContext?.isRemote).toBe(true);
    });

    it('handles an array-valued bugtrack-trace header', () => {
      const carrier = {
        [BUGTRACK_TRACE_HEADER]: [`${TRACE_ID}-${PARENT_SPAN_ID}-1`],
      };

      const getter = {
        keys: (c: Record<string, unknown>) => Object.keys(c),
        get: (c: Record<string, unknown>, key: string) => c[key] as string | string[] | undefined,
      };

      const extractedContext = propagator.extract(context.active(), carrier, getter);

      const spanContext = trace.getSpanContext(extractedContext);
      expect(spanContext?.traceId).toBe(TRACE_ID);
      expect(spanContext?.spanId).toBe(PARENT_SPAN_ID);
    });

    it('returns the context unchanged when there is no incoming trace', () => {
      const carrier = {};

      const extractedContext = propagator.extract(context.active(), carrier, defaultTextMapGetter);

      expect(trace.getSpanContext(extractedContext)).toBeUndefined();
    });
  });
});
