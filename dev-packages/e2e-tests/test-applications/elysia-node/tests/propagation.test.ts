import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { waitForStreamedSpan, getSpanOp } from '@bugtrack-internal/test-utils';

test('Includes bugtrack-trace and baggage in response headers', async ({ baseURL }) => {
  const response = await fetch(`${baseURL}/test-success`);

  const bugtrackTrace = response.headers.get('bugtrack-trace');
  const baggage = response.headers.get('baggage');

  expect(bugtrackTrace).toMatch(/[a-f0-9]{32}-[a-f0-9]{16}-[01]/);
  expect(baggage).toContain('bugtrack-environment=qa');
  expect(baggage).toContain('bugtrack-trace_id=');
});

test('Propagates trace for outgoing fetch requests', async ({ baseURL }) => {
  const id = randomUUID();

  const inboundSegmentPromise = waitForStreamedSpan('elysia-node', segmentEvent => {
    if (!segmentEvent.is_segment) return false;
    return getSpanOp(segmentEvent!) === 'http.server' && segmentEvent.name === 'GET /test-inbound-headers/:id';
  });

  const outboundSegmentPromise = waitForStreamedSpan('elysia-node', segmentEvent => {
    if (!segmentEvent.is_segment) return false;
    return getSpanOp(segmentEvent!) === 'http.server' && segmentEvent.name === 'GET /test-outgoing-fetch/:id';
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch/${id}`);
  const data = await response.json();

  const inboundSegment = await inboundSegmentPromise;
  const outboundSegment = await outboundSegmentPromise;

  const traceId = outboundSegment?.trace_id;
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
  expect(inboundSegment?.trace_id).toBe(traceId);
});

test('Propagates trace for outgoing fetch to external allowed URL', async ({ baseURL }) => {
  const inboundSegmentPromise = waitForStreamedSpan('elysia-node', segmentEvent => {
    if (!segmentEvent.is_segment) return false;
    return (
      getSpanOp(segmentEvent!) === 'http.server' && segmentEvent.name === 'GET /test-outgoing-fetch-external-allowed'
    );
  });

  const response = await fetch(`${baseURL}/test-outgoing-fetch-external-allowed`);
  const data = await response.json();

  const inboundSegment = await inboundSegmentPromise;
  const traceId = inboundSegment?.trace_id;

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
  const inboundSegmentPromise = waitForStreamedSpan(
    'elysia-node',
    segment =>
      segment.is_segment &&
      getSpanOp(segment) === 'http.server' &&
      segment.name === 'GET /test-outgoing-fetch-external-disallowed',
  );

  const response = await fetch(`${baseURL}/test-outgoing-fetch-external-disallowed`);
  const data = await response.json();

  await inboundSegmentPromise;

  expect(data.route).toBe('/external-disallowed');
  expect(data.headers?.['bugtrack-trace']).toBeUndefined();
  expect(data.headers?.baggage).toBeUndefined();
});
