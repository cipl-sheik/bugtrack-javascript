import { afterAll, describe, expect, test } from 'vitest';
import { cleanupChildProcesses, createRunner } from '../../../utils/runner';

describe('getTraceMetaTags', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  test('injects <meta> tags with trace from incoming headers', async () => {
    const traceId = 'cd7ee7a6fe3ebe7ab9c3271559bc203c';
    const parentSpanId = '100ff0980e7a4ead';

    const runner = createRunner(__dirname, 'server.js').start();

    const response = await runner.makeRequest<{ response: string }>('get', '/test', {
      headers: {
        'bugtrack-trace': `${traceId}-${parentSpanId}-1`,
        baggage: 'bugtrack-environment=production,bugtrack-sample_rand=0.42',
      },
    });

    const html = response?.response;

    expect(html).toMatch(/<meta name="bugtrack-trace" content="cd7ee7a6fe3ebe7ab9c3271559bc203c-[a-z\d]{16}-1"\/>/);
    expect(html).toContain('<meta name="baggage" content="bugtrack-environment=production,bugtrack-sample_rand=0.42"/>');
  });

  test('injects <meta> tags with new trace if no incoming headers', async () => {
    const runner = createRunner(__dirname, 'server.js').start();

    const response = await runner.makeRequest<{ response: string }>('get', '/test');

    const html = response?.response;

    const traceId = html?.match(/<meta name="bugtrack-trace" content="([a-z\d]{32})-[a-z\d]{16}-1"\/>/)?.[1];
    expect(traceId).not.toBeUndefined();

    expect(html).toContain('<meta name="baggage"');
    expect(html).toContain(`bugtrack-trace_id=${traceId}`);
  });

  test('injects <meta> tags with negative sampling decision if tracesSampleRate is 0', async () => {
    const runner = createRunner(__dirname, 'server-tracesSampleRate-zero.js').start();

    const response = await runner.makeRequest<{ response: string }>('get', '/test');

    const html = response?.response;

    const traceId = html?.match(/<meta name="bugtrack-trace" content="([a-z\d]{32})-[a-z\d]{16}-0"\/>/)?.[1];
    expect(traceId).not.toBeUndefined();

    expect(html).toContain('<meta name="baggage"');
    expect(html).toContain(`bugtrack-trace_id=${traceId}`);
    expect(html).toContain('bugtrack-sampled=false');
  });

  test("doesn't inject bugtrack tracing <meta> tags if SDK is disabled", async () => {
    const traceId = 'cd7ee7a6fe3ebe7ab9c3271559bc203c';
    const parentSpanId = '100ff0980e7a4ead';

    const runner = createRunner(__dirname, 'server-sdk-disabled.js').start();

    const response = await runner.makeRequest<{ response: string }>('get', '/test', {
      headers: {
        'bugtrack-trace': `${traceId}-${parentSpanId}-1`,
        baggage: 'bugtrack-environment=production',
      },
    });

    const html = response?.response;

    expect(html).not.toContain('"bugtrack-trace"');
    expect(html).not.toContain('"baggage"');
  });
});
