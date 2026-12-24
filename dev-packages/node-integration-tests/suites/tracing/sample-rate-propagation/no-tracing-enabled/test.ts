import { parseBaggageHeader } from '@bugtrack/core';
import { afterAll, describe, expect, test } from 'vitest';
import { cleanupChildProcesses, createRunner } from '../../../../utils/runner';

const LIFECYCLES = ['stream', 'static'] as const;

describe('parentSampleRate propagation with no tracing enabled', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  test('should propagate an incoming sample rate', async () => {
    const runner = createRunner(__dirname, 'server.js').start();
    const response = await runner.makeRequest('get', '/check', {
      headers: {
        'bugtrack-trace': '530699e319cc067ce440315d74acb312-414dc2a08d5d1dac-1',
        baggage: 'bugtrack-sample_rate=0.1337',
      },
    });

    expect((response as any).propagatedData.baggage).toMatch(/bugtrack-sample_rate=0\.1337/);
  });

  test.each(LIFECYCLES)(
    'propagates a client-only DSC for an incoming trace without baggage (traceLifecycle: %s)',
    async lifecycle => {
      const runner = createRunner(__dirname, 'server.js').withEnv({ TRACE_LIFECYCLE: lifecycle }).start();
      const response = await runner.makeRequest('get', '/check', {
        headers: {
          'bugtrack-trace': '530699e319cc067ce440315d74acb312-414dc2a08d5d1dac-1',
        },
      });

      expect(parseBaggageHeader((response as any).propagatedData.baggage)).toStrictEqual({
        'bugtrack-environment': 'production',
        'bugtrack-public_key': 'public',
        'bugtrack-release': '1.0',
        'bugtrack-trace_id': '530699e319cc067ce440315d74acb312',
      });
    },
  );

  test('should not propagate a sample rate for root traces', async () => {
    const runner = createRunner(__dirname, 'server.js').start();
    const response = await runner.makeRequest('get', '/check');
    expect((response as any).propagatedData.baggage).not.toMatch(/bugtrack-sample_rate/);
  });
});
