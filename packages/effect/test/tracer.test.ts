import { BUGTRACK_OP, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { describe, expect, it } from '@effect/vitest';
import * as bugtrackCore from '@bugtrack/core';
import * as bugtrackCoreBrowser from '@bugtrack/core/browser';
import { ServerRuntimeClient } from '@bugtrack/core/server';
import { Effect, Exit } from 'effect';
import { TestClock } from 'effect/testing';
import * as Tracer from 'effect/Tracer';
import { afterEach, beforeEach, vi } from 'vitest';
import { Tracer as clientTracer } from '../src/client/tracer';
import { Tracer as serverTracer } from '../src/server/tracer';
import { layerExternalSpan } from '../src/tracer';

// The two variants differ only in which module they start spans through, so spying on `spanApi` also
// asserts that wiring: the client tracer must go through `@bugtrack/core/browser` (which installs
// `spanStreamingIntegration`) and the server tracer through the plain `@bugtrack/core`.
const VARIANTS = [
  { variant: 'client', tracer: clientTracer, spanApi: bugtrackCoreBrowser as SpanApi },
  { variant: 'server', tracer: serverTracer, spanApi: bugtrackCore as SpanApi },
];

interface SpanApi {
  startInactiveSpan: typeof bugtrackCore.startInactiveSpan;
}

function mockSpan(overrides: Record<string, unknown> = {}): bugtrackCore.Span {
  return {
    spanContext: () => ({ spanId: 'test-span-id', traceId: 'test-trace-id' }),
    isRecording: () => true,
    setAttribute: vi.fn(),
    setStatus: vi.fn(),
    addEvent: vi.fn(),
    end: vi.fn(),
    ...overrides,
  } as unknown as bugtrackCore.Span;
}

describe.each(VARIANTS)('Tracer ($variant)', ({ variant, tracer, spanApi }) => {
  const withBugTrackTracer = <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.withTracer(effect, tracer);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.effect('sets span status to ok on success', () =>
    Effect.gen(function* () {
      const setStatusCalls: Array<{ code: number; message?: string }> = [];

      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(() =>
        mockSpan({ setStatus: (status: { code: number; message?: string }) => setStatusCalls.push(status) }),
      );

      yield* Effect.withSpan('success-span')(Effect.succeed('ok'));

      expect(setStatusCalls).toContainEqual({ code: 1 });
    }).pipe(withBugTrackTracer),
  );

  it.effect('sets span status to error on failure', () =>
    Effect.gen(function* () {
      const setStatusCalls: Array<{ code: number; message?: string }> = [];

      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(() =>
        mockSpan({ setStatus: (status: { code: number; message?: string }) => setStatusCalls.push(status) }),
      );

      yield* Effect.withSpan('error-span')(Effect.fail('test-error')).pipe(Effect.catchCause(() => Effect.void));

      expect(setStatusCalls).toContainEqual({ code: 2, message: 'test-error' });
    }).pipe(withBugTrackTracer),
  );

  it.effect('sets span status to error on defect', () =>
    Effect.gen(function* () {
      const setStatusCalls: Array<{ code: number; message?: string }> = [];

      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(() =>
        mockSpan({ setStatus: (status: { code: number; message?: string }) => setStatusCalls.push(status) }),
      );

      yield* Effect.withSpan('defect-span')(Effect.die('fatal-defect')).pipe(Effect.catchDefect(() => Effect.void));

      expect(setStatusCalls).toContainEqual({ code: 2, message: 'fatal-defect' });
    }).pipe(withBugTrackTracer),
  );

  it.effect('propagates BugTrack span context via withActiveSpan', () =>
    Effect.gen(function* () {
      const withActiveSpanCalls: bugtrackCore.Span[] = [];

      vi.spyOn(bugtrackCore, 'withActiveSpan').mockImplementation(
        <T>(span: bugtrackCore.Span | null, callback: (scope: bugtrackCore.Scope) => T): T => {
          if (span) {
            withActiveSpanCalls.push(span);
          }
          return callback({} as bugtrackCore.Scope);
        },
      );

      yield* Effect.withSpan('context-span')(Effect.succeed('done'));

      expect(withActiveSpanCalls.length).toBeGreaterThan(0);
    }).pipe(withBugTrackTracer),
  );

  /** Captures the attributes the tracer passes to `startInactiveSpan` for a given Effect span name. */
  const attributesFor = (spanName: string, kind?: Tracer.SpanKind) =>
    Effect.gen(function* () {
      let capturedAttributes: Record<string, unknown> | undefined;

      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(options => {
        capturedAttributes = options.attributes;
        return mockSpan();
      });

      yield* Effect.withSpan(spanName, { kind })(Effect.succeed('ok'));

      return capturedAttributes;
    }).pipe(withBugTrackTracer);

  // A name we cannot map belongs to user code or a third-party library. Leaving op and origin unset
  // keeps the core defaults (no op, `manual` origin) rather than claiming we instrumented the span.
  it.effect("starts spans on BugTrack's clock and keeps Effect's duration for an explicit end time", () =>
    Effect.gen(function* () {
      const end = vi.fn();
      const addEvent = vi.fn();
      let bugtrackStartTime: number | undefined;
      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(options => {
        bugtrackStartTime = options.startTime as number;
        return mockSpan({ end, addEvent });
      });

      // `it.effect` runs on Effect's `TestClock`, which is far from the wall clock.
      yield* TestClock.adjust('1 hour');
      const before = bugtrackCore.timestampInSeconds();
      const span = yield* Effect.makeSpan('manual-span');
      const after = bugtrackCore.timestampInSeconds();
      span.event('my-event', span.status.startTime + BigInt(1_000_000_000));
      span.end(span.status.startTime + BigInt(2_500_000_000), Exit.void);

      expect(bugtrackStartTime).toBeGreaterThanOrEqual(before);
      expect(bugtrackStartTime).toBeLessThanOrEqual(after);
      expect(addEvent).toHaveBeenCalledWith('my-event', undefined, bugtrackStartTime! + 1);
      expect(end).toHaveBeenCalledWith(bugtrackStartTime! + 2.5);
    }).pipe(withBugTrackTracer),
  );

  it.effect("uses BugTrack's clock for the end time if Effect's tracer timing is disabled", () =>
    Effect.gen(function* () {
      const end = vi.fn();
      vi.spyOn(spanApi, 'startInactiveSpan').mockImplementation(() => mockSpan({ end }));

      yield* TestClock.adjust('1 hour');
      yield* Effect.withSpan('untimed-span')(Effect.succeed('ok')).pipe(Effect.withTracerTiming(false));

      expect(end).toHaveBeenCalledWith(undefined);
    }).pipe(withBugTrackTracer),
  );

  it.effect('leaves origin and op unset for spans it cannot map', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('my-operation');

      expect(attributes?.[BUGTRACK_ORIGIN]).toBeUndefined();
      expect(attributes?.[BUGTRACK_OP]).toBeUndefined();
      expect(attributes).not.toHaveProperty(BUGTRACK_ORIGIN);
      expect(attributes).not.toHaveProperty(BUGTRACK_OP);
    }),
  );

  it.effect('sets origin and op for http.server spans', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('http.server GET /api/users');

      expect(attributes?.[BUGTRACK_ORIGIN]).toBe('auto.http.effect');
      expect(attributes?.[BUGTRACK_OP]).toBe('http.server');
    }),
  );

  it.effect('sets origin and op for http.client spans', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('http.client GET https://api.example.com');

      expect(attributes?.[BUGTRACK_ORIGIN]).toBe('auto.http.effect');
      expect(attributes?.[BUGTRACK_OP]).toBe('http.client');
    }),
  );

  it.effect('sets origin and op for server spans named after the request method', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('GET', 'server');

      expect(attributes?.[BUGTRACK_ORIGIN]).toBe('auto.http.effect');
      expect(attributes?.[BUGTRACK_OP]).toBe('http.server');
    }),
  );

  it.effect('sets origin and op for client spans named after the request method', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('POST', 'client');

      expect(attributes?.[BUGTRACK_ORIGIN]).toBe('auto.http.effect');
      expect(attributes?.[BUGTRACK_OP]).toBe('http.client');
    }),
  );

  it.effect('leaves origin and op unset for internal spans named after a request method', () =>
    Effect.gen(function* () {
      const attributes = yield* attributesFor('GET');

      expect(attributes).not.toHaveProperty(BUGTRACK_ORIGIN);
      expect(attributes).not.toHaveProperty(BUGTRACK_OP);
    }),
  );

  describe('trace structure', () => {
    const traceId = 'a'.repeat(32);
    const spanId = 'b'.repeat(16);

    beforeEach(() => {
      const client = new ServerRuntimeClient({
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
        integrations: [],
        transport: () => bugtrackCore.createTransport({ recordDroppedEvent: () => undefined }, () => Promise.resolve({})),
        stackParser: () => [],
        tracesSampleRate: 1,
        traceLifecycle: 'static',
      });
      bugtrackCore.getCurrentScope().setClient(client);
      client.init();
    });

    afterEach(() => {
      bugtrackCore.getCurrentScope().setClient(undefined);
    });

    const currentBugTrackSpan = Effect.map(
      Effect.currentSpan,
      span => (span as unknown as { bugtrackSpan: bugtrackCore.Span }).bugtrackSpan,
    );

    const run = <A, E>(effect: Effect.Effect<A, E>): A => Effect.runSync(Effect.withTracer(effect, tracer));

    it('treats an external parent as no parent without the external span layer', () => {
      const parent = Tracer.externalSpan({ traceId, spanId, sampled: true });
      const span = run(Effect.withSpan('reactor', { parent })(currentBugTrackSpan));

      expect(bugtrackCore.spanToJSON(span).trace_id).not.toBe(traceId);
      expect(bugtrackCore.spanToJSON(span).parent_span_id).toBeUndefined();
    });

    it('nests a span with an ignored external parent under the enclosing Effect span', () => {
      const parent = Tracer.externalSpan({ traceId, spanId, sampled: true });
      const [outer, inner] = run(
        Effect.withSpan('outer')(
          Effect.all([currentBugTrackSpan, Effect.withSpan('inner', { parent })(currentBugTrackSpan)]),
        ),
      );

      expect(bugtrackCore.spanToJSON(inner)).toMatchObject({
        trace_id: bugtrackCore.spanToJSON(outer).trace_id,
        parent_span_id: outer.spanContext().spanId,
      });
    });

    it('continues the trace of an external parent as a new root span with the external span layer', () => {
      const parent = Tracer.externalSpan({ traceId, spanId, sampled: true });
      const span = run(
        Effect.withSpan('reactor', { parent })(currentBugTrackSpan).pipe(Effect.provide(layerExternalSpan)),
      );

      expect(bugtrackCore.spanToJSON(span)).toMatchObject({ trace_id: traceId, parent_span_id: spanId });
      expect(bugtrackCore.spanIsSampled(span)).toBe(true);
      expect(bugtrackCore.getDynamicSamplingContextFromSpan(span)).toMatchObject({
        trace_id: traceId,
        public_key: 'public',
        sampled: 'true',
      });
    });

    it('honors the sampling decision of an external parent', () => {
      const parent = Tracer.externalSpan({ traceId, spanId, sampled: false });
      const span = run(
        Effect.withSpan('reactor', { parent })(currentBugTrackSpan).pipe(Effect.provide(layerExternalSpan)),
      );

      expect(bugtrackCore.spanToJSON(span).trace_id).toBe(traceId);
      expect(bugtrackCore.spanIsSampled(span)).toBe(false);
    });

    it('does not nest a root: true span under the enclosing Effect span', () => {
      const [outer, inner] = run(
        Effect.withSpan('outer')(
          Effect.all([currentBugTrackSpan, Effect.withSpan('inner', { root: true })(currentBugTrackSpan)]),
        ),
      );

      expect(bugtrackCore.spanToJSON(inner).parent_span_id).toBeUndefined();
      if (variant === 'server') {
        expect(bugtrackCore.spanToJSON(inner).trace_id).not.toBe(bugtrackCore.spanToJSON(outer).trace_id);
      } else {
        expect(bugtrackCore.spanToJSON(inner).trace_id).toBe(bugtrackCore.spanToJSON(outer).trace_id);
      }
    });

    it('nests a parentless Effect span under a foreign active BugTrack span', () => {
      bugtrackCore.startSpan({ name: 'http.server' }, request => {
        const span = run(Effect.withSpan('handler')(currentBugTrackSpan));

        expect(bugtrackCore.spanToJSON(span).parent_span_id).toBe(request.spanContext().spanId);
        expect(bugtrackCore.spanToJSON(span).trace_id).toBe(request.spanContext().traceId);
      });
    });

    it('does not parent a parentless Effect span on a span leaked from another fiber', () => {
      const leaked = run(Effect.withSpan('other-fiber')(currentBugTrackSpan));

      bugtrackCore.withActiveSpan(leaked, () => {
        const span = run(Effect.withSpan('root')(currentBugTrackSpan));

        expect(bugtrackCore.spanToJSON(span).parent_span_id).toBeUndefined();
      });
    });

    it('does not parent a parentless Effect span on an unsampled span leaked from another fiber', () => {
      const leaked = bugtrackCore.withScope(scope => {
        scope.setPropagationContext({ traceId, sampled: false, sampleRand: 0.5 });
        return run(Effect.withSpan('unsampled-fiber')(currentBugTrackSpan));
      });
      expect(bugtrackCore.spanIsSampled(leaked)).toBe(false);

      bugtrackCore.withActiveSpan(leaked, () => {
        const span = run(Effect.withSpan('root')(currentBugTrackSpan));

        expect(bugtrackCore.spanIsSampled(span)).toBe(true);
        expect(bugtrackCore.spanToJSON(span).parent_span_id).toBeUndefined();
      });
    });

    it('keeps a parentless Effect span in a trace the user continued', () => {
      bugtrackCore.continueTrace({ bugtrackTrace: `${traceId}-${spanId}-1`, baggage: undefined }, () => {
        const span = run(Effect.withSpan('handler')(currentBugTrackSpan));

        expect(bugtrackCore.spanToJSON(span)).toMatchObject({ trace_id: traceId, parent_span_id: spanId });
      });
    });

    if (variant === 'server') {
      it('starts a new trace for every parentless Effect span', () => {
        const processTraceId = bugtrackCore.getCurrentScope().getPropagationContext().traceId;
        const first = run(Effect.withSpan('first')(currentBugTrackSpan));
        const second = run(Effect.withSpan('second')(currentBugTrackSpan));

        expect(bugtrackCore.spanToJSON(first).trace_id).not.toBe(processTraceId);
        expect(bugtrackCore.spanToJSON(second).trace_id).not.toBe(processTraceId);
        expect(bugtrackCore.spanToJSON(first).trace_id).not.toBe(bugtrackCore.spanToJSON(second).trace_id);
      });
    } else {
      it('keeps parentless Effect spans in the page trace', () => {
        const pageTraceId = bugtrackCore.getCurrentScope().getPropagationContext().traceId;
        const first = run(Effect.withSpan('first')(currentBugTrackSpan));
        const second = run(Effect.withSpan('second')(currentBugTrackSpan));

        expect(bugtrackCore.spanToJSON(first).trace_id).toBe(pageTraceId);
        expect(bugtrackCore.spanToJSON(second).trace_id).toBe(pageTraceId);
      });
    }
  });
});
