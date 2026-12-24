import { afterAll, describe, expect, test } from 'vitest';
import { cleanupChildProcesses, createRunner } from '../../../utils/runner';

describe('getTraceMetaTags', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  test('injects bugtrack tracing <meta> tags without sampled flag for Tracing Without Performance', async () => {
    const runner = createRunner(__dirname, 'server.js').start();

    const response = await runner.makeRequest('get', '/test');

    // @ts-ignore - response is defined, types just don't reflect it
    const html = response?.response as unknown as string;

    const [, traceId, spanId] = html.match(/<meta name="bugtrack-trace" content="([a-f\d]{32})-([a-f\d]{16})"\/>/) || [
      undefined,
      undefined,
      undefined,
    ];

    expect(traceId).toBeDefined();
    expect(spanId).toBeDefined();

    const bugtrackBaggageContent = html.match(/<meta name="baggage" content="(.*)"\/>/)?.[1];

    expect(bugtrackBaggageContent).toContain('bugtrack-environment=production');
    expect(bugtrackBaggageContent).toContain('bugtrack-public_key=public');
    expect(bugtrackBaggageContent).toContain(`bugtrack-trace_id=${traceId}`);
    expect(bugtrackBaggageContent).not.toContain('bugtrack-sampled=');
  });
});
