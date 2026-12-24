import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@bugtrack-internal/test-utils';

test('Includes bugtrack-trace and baggage in response headers', async ({ baseURL }) => {
  const response = await fetch(`${baseURL}/test-success`);

  const bugtrackTrace = response.headers.get('bugtrack-trace');
  const baggage = response.headers.get('baggage');

  expect(bugtrackTrace).toMatch(/[a-f0-9]{32}-[a-f0-9]{16}-[01]/);
  expect(baggage).toContain('bugtrack-environment=qa');
  expect(baggage).toContain('bugtrack-trace_id=');
});

// Bun's native fetch does not emit undici diagnostics channels, so the
// nativeNodeFetchIntegration cannot see these requests. `@bugtrack/bun`'s
// `fetchIntegration` instead patches the global `fetch` (like Cloudflare), which
// is what creates the spans and injects bugtrack-trace/baggage headers below.

test('Propagates trace for outgoing fetch requests', async ({ baseURL }) => {
  const id = randomUUID();

  const inboundTransactionPromise = waitForTransaction('elysia-bun', transactionEvent => {
    return (
      transactionEvent.contexts?.trace?.op === 'http.server' &&
      transactionEvent.transaction === 'GET /test-inbound-headers/:id'
    );
  });

  const outboundTransactionPromise = waitForTransaction('elysia-bun', transactionEvent => {
    return (
      transactionEvent.contexts?.trace?.op === 'http.server' &&
      transactionEvent.transaction === 'GET /test-outgoing-fetch/:id'
    );
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch/${id}`);
  const data = await response.json();

  const inboundTransaction = await inboundTransactionPromise;
  const outboundTransaction = await outboundTransactionPromise;

  const traceId = outboundTransaction?.contexts?.trace?.trace_id;
  expect(traceId).toEqual(expect.any(String));

  // Verify bugtrack-trace header was propagated to the inbound request
  const inboundHeaderBugTrackTrace = data.headers?.['bugtrack-trace'];
  const inboundHeaderBaggage = data.headers?.['baggage'];

  expect(inboundHeaderBugTrackTrace).toMatch(new RegExp(`^${traceId}-[a-f0-9]{16}-1$`));
  expect(inboundHeaderBaggage).toBeDefined();

  const baggage = (inboundHeaderBaggage || '').split(',');
  expect(baggage).toEqual(
    expect.arrayContaining([
      'bugtrack-environment=qa',
      `bugtrack-trace_id=${traceId}`,
      expect.stringMatching(/bugtrack-public_key=/),
    ]),
  );

  // Both transactions should share the same trace ID
  expect(inboundTransaction.contexts?.trace?.trace_id).toBe(traceId);
});

test('Propagates trace for outgoing fetch to external allowed URL', async ({ baseURL }) => {
  const inboundTransactionPromise = waitForTransaction('elysia-bun', transactionEvent => {
    return (
      transactionEvent.contexts?.trace?.op === 'http.server' &&
      transactionEvent.transaction === 'GET /test-outgoing-fetch-external-allowed'
    );
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch-external-allowed`);
  const data = await response.json();

  const inboundTransaction = await inboundTransactionPromise;
  const traceId = inboundTransaction?.contexts?.trace?.trace_id;

  expect(traceId).toEqual(expect.any(String));

  expect(data.route).toBe('/external-allowed');
  expect(data.headers?.['bugtrack-trace']).toMatch(/[a-f0-9]{32}-[a-f0-9]{16}-1/);
  expect(data.headers?.baggage).toBeDefined();

  const baggage = (data.headers.baggage || '').split(',');
  expect(baggage).toEqual(
    expect.arrayContaining([
      'bugtrack-environment=qa',
      `bugtrack-trace_id=${traceId}`,
      expect.stringMatching(/bugtrack-public_key=/),
    ]),
  );
});

test('Does not propagate outgoing fetch requests not covered by tracePropagationTargets', async ({ baseURL }) => {
  const inboundTransactionPromise = waitForTransaction('elysia-bun', transactionEvent => {
    return (
      transactionEvent.contexts?.trace?.op === 'http.server' &&
      transactionEvent.transaction === 'GET /test-outgoing-fetch-external-disallowed'
    );
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch-external-disallowed`);
  const data = await response.json();

  await inboundTransactionPromise;

  expect(data.route).toBe('/external-disallowed');
  expect(data.headers?.['bugtrack-trace']).toBeUndefined();
  expect(data.headers?.baggage).toBeUndefined();
});
