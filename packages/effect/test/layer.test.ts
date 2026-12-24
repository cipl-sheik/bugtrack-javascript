import { describe, expect, it } from '@effect/vitest';
import * as bugtrackCore from '@bugtrack/core';
import * as bugtrackCoreBrowser from '@bugtrack/core/browser';
import type { Log } from '@bugtrack/core';
import { getClient, getMainCarrier, SDK_VERSION } from '@bugtrack/core';
import { Effect, Layer } from 'effect';
import * as References from 'effect/References';
import { afterEach, beforeEach, vi } from 'vitest';
import * as bugtrackClient from '../src/index.client';
import * as bugtrackServer from '../src/index.server';

const TEST_DSN = 'https://username@domain/123';

function getMockTransport() {
  return () => ({
    send: vi.fn().mockResolvedValue({}),
    flush: vi.fn().mockResolvedValue(true),
  });
}

describe.each([
  [
    {
      subSdkName: 'browser',
      BugTrack: bugtrackClient,
      startInactiveSpan: bugtrackCoreBrowser as { startInactiveSpan: typeof bugtrackCore.startInactiveSpan },
    },
  ],
  [
    {
      subSdkName: 'node',
      BugTrack: bugtrackServer,
      startInactiveSpan: bugtrackCore as { startInactiveSpan: typeof bugtrackCore.startInactiveSpan },
    },
  ],
])('layer ($subSdkName)', ({ subSdkName, BugTrack, startInactiveSpan }) => {
  beforeEach(() => {
    getMainCarrier().__BUGTRACK__ = undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a valid Effect layer', () => {
    const layer = BugTrack.layer({
      dsn: TEST_DSN,
      transport: getMockTransport(),
    });

    expect(layer).toBeDefined();
    expect(Layer.isLayer(layer)).toBe(true);
  });

  it.effect('applies SDK metadata', () =>
    Effect.gen(function* () {
      yield* Effect.void;

      const client = getClient();
      const metadata = client?.getOptions()._metadata?.sdk;

      expect(metadata?.name).toBe('bugtrack.javascript.effect');
      expect(metadata?.packages).toEqual([
        { name: 'npm:@bugtrack/effect', version: SDK_VERSION },
        { name: `npm:@bugtrack/${subSdkName}`, version: SDK_VERSION },
      ]);
    }).pipe(
      Effect.provide(
        BugTrack.layer({
          dsn: TEST_DSN,
          transport: getMockTransport(),
        }),
      ),
    ),
  );

  it.effect('layer can be provided to an Effect program', () =>
    Effect.gen(function* () {
      const result = yield* Effect.succeed('test-result');
      expect(result).toBe('test-result');
    }).pipe(
      Effect.provide(
        BugTrack.layer({
          dsn: TEST_DSN,
          transport: getMockTransport(),
        }),
      ),
    ),
  );

  it.effect('layer enables tracing when tracer is set', () =>
    Effect.gen(function* () {
      const startInactiveSpanMock = vi.spyOn(startInactiveSpan, 'startInactiveSpan');

      const result = yield* Effect.withSpan('test-span')(Effect.succeed('traced'));
      expect(result).toBe('traced');
      expect(startInactiveSpanMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'test-span' }));
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          BugTrack.layer({
            dsn: TEST_DSN,
            transport: getMockTransport(),
          }),
          BugTrack.layerTracer,
        ),
      ),
    ),
  );

  it.effect('layer can be composed with tracer', () =>
    Effect.gen(function* () {
      const startInactiveSpanMock = vi.spyOn(startInactiveSpan, 'startInactiveSpan');

      const result = yield* Effect.succeed(42).pipe(
        Effect.map(n => n * 2),
        Effect.withSpan('computation'),
      );
      expect(result).toBe(84);
      expect(startInactiveSpanMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'computation' }));
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          BugTrack.layer({
            dsn: TEST_DSN,
            transport: getMockTransport(),
          }),
          BugTrack.layerTracer,
        ),
      ),
    ),
  );

  it.effect('layer can be composed with logger', () => {
    const logs: Log[] = [];

    return Effect.gen(function* () {
      yield* Effect.logInfo('test log');
      expect(logs).toEqual([expect.objectContaining({ level: 'info', message: 'test log' })]);
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          BugTrack.layer({
            dsn: TEST_DSN,
            enableLogs: true,
            beforeSendLog: log => {
              logs.push(log);
              return log;
            },
            transport: getMockTransport(),
          }),
          BugTrack.layerLogger,
        ),
      ),
    );
  });

  it.effect('layer can be composed with all Effect features', () =>
    Effect.gen(function* () {
      const startInactiveSpanMock = vi.spyOn(startInactiveSpan, 'startInactiveSpan');

      yield* Effect.logInfo('starting computation');
      const result = yield* Effect.succeed(42).pipe(
        Effect.map(n => n * 2),
        Effect.withSpan('computation'),
      );
      yield* Effect.logInfo('computation complete');
      expect(result).toBe(84);
      expect(startInactiveSpanMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'computation' }));
    }).pipe(
      Effect.provideService(References.MinimumLogLevel, 'All'),
      Effect.provide(
        Layer.mergeAll(
          BugTrack.layer({
            dsn: TEST_DSN,
            transport: getMockTransport(),
          }),
          BugTrack.layerTracer,
          BugTrack.layerLogger,
        ),
      ),
    ),
  );
});
