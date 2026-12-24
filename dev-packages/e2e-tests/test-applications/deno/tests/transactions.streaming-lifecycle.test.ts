import { expect, test } from '@playwright/test';
import { BUGTRACK_KIND } from '@bugtrack/conventions/attributes';
import { getSpanOp } from '@bugtrack-internal/test-utils';

import { collectRequestSpans } from './utils';

const SEGMENT_SPAN = {
  attributes: {
    ['bugtrack.trace_lifecycle']: {
      type: 'string',
      value: 'stream',
    },
    // The e2e app is served over localhost (`baseURL: http://localhost:<port>`).
    'bugtrack.is_localhost': {
      type: 'boolean',
      value: true,
    },
    'app.start_time': {
      type: 'string',
      value: expect.any(String),
    },
    'client.address': {
      type: 'string',
      value: expect.any(String),
    },
    'client.port': {
      type: 'integer',
      value: expect.any(Number),
    },
    'device.archs': {
      type: 'array',
      value: expect.any(Array),
    },
    'device.processor_count': {
      type: 'integer',
      value: expect.any(Number),
    },
    'http.request.header.accept': {
      type: 'array',
      value: ['*/*'],
    },
    'http.request.header.accept-encoding': {
      type: 'array',
      value: ['gzip, deflate'],
    },
    'http.request.header.accept-language': {
      type: 'array',
      value: ['*'],
    },
    'http.request.header.connection': {
      type: 'array',
      value: ['keep-alive'],
    },
    'http.request.header.host': {
      type: 'array',
      value: [expect.stringMatching(/^localhost:\d+$/)],
    },
    'http.request.header.sec-fetch-mode': {
      type: 'array',
      value: ['cors'],
    },
    'http.request.header.user-agent': {
      type: 'array',
      value: ['node'],
    },
    'http.request.method': {
      type: 'string',
      value: 'GET',
    },
    'http.response.header.content-type': {
      type: 'array',
      value: ['application/json'],
    },
    'http.response.status_code': {
      type: 'integer',
      value: expect.any(Number),
    },
    'network.protocol.name': {
      type: 'string',
      value: 'http',
    },
    'os.name': {
      type: 'string',
      value: expect.any(String),
    },
    'os.version': {
      type: 'string',
      value: expect.any(String),
    },
    'bugtrack.environment': {
      type: 'string',
      value: 'qa',
    },
    [BUGTRACK_KIND]: {
      type: 'string',
      value: 'server',
    },
    'bugtrack.op': {
      type: 'string',
      value: 'http.server',
    },
    'bugtrack.origin': {
      type: 'string',
      value: 'auto.http.deno',
    },
    'bugtrack.sample_rate': {
      type: 'integer',
      value: 1,
    },
    'bugtrack.sdk.name': {
      type: 'string',
      value: 'bugtrack.javascript.deno',
    },
    'bugtrack.sdk.version': {
      type: 'string',
      value: expect.any(String),
    },
    'bugtrack.sdk.integrations': {
      type: 'array',
      value: expect.arrayContaining(['SpanStreaming']),
    },
    'bugtrack.segment.id': {
      type: 'string',
      value: expect.stringMatching(/^[\da-f]{16}$/),
    },
    'bugtrack.segment.name': {
      type: 'string',
      value: 'GET',
    },
    'bugtrack.segment.name.source': {
      type: 'string',
      value: 'url',
    },
    'server.address': {
      type: 'string',
      value: expect.any(String),
    },
    'url.full': {
      type: 'string',
      value: expect.stringMatching(/^http:\/\/localhost:\d+\/test-bugtrack-span$/),
    },
    'url.path': {
      type: 'string',
      value: '/test-bugtrack-span',
    },
    'url.port': {
      type: 'integer',
      value: expect.any(Number),
    },
    'url.scheme': {
      type: 'string',
      value: 'http',
    },
    'user.ip_address': {
      type: 'string',
      value: expect.any(String),
    },
    'user_agent.original': {
      type: 'string',
      value: 'node',
    },
    'process.runtime.engine.name': {
      type: 'string',
      value: 'v8',
    },
    'process.runtime.engine.version': {
      type: 'string',
      value: expect.any(String),
    },
  },
  end_timestamp: expect.any(Number),
  is_segment: true,
  name: 'GET',
  span_id: expect.stringMatching(/^[\da-f]{16}$/),
  start_timestamp: expect.any(Number),
  status: 'ok',
  trace_id: expect.stringMatching(/^[\da-f]{32}$/),
};

const CHILD_SPAN_ATTRIBUTES = {
  ['bugtrack.trace_lifecycle']: {
    type: 'string',
    value: 'stream',
  },
  'bugtrack.is_localhost': {
    type: 'boolean',
    value: true,
  },
  'bugtrack.environment': {
    type: 'string',
    value: 'qa',
  },
  'bugtrack.origin': {
    type: 'string',
    value: 'manual',
  },
  'bugtrack.sdk.name': {
    type: 'string',
    value: 'bugtrack.javascript.deno',
  },
  'bugtrack.sdk.version': {
    type: 'string',
    value: expect.any(String),
  },
  'bugtrack.segment.id': {
    type: 'string',
    value: expect.stringMatching(/^[\da-f]{16}$/),
  },
  'bugtrack.segment.name': {
    type: 'string',
    value: 'GET',
  },
};

test('Sends streamed spans (http.server and manual with BugTrack.startSpan)', async ({ baseURL }) => {
  const spansPromise = collectRequestSpans('/test-bugtrack-span');

  await fetch(`${baseURL}/test-bugtrack-span`);

  const spans = await spansPromise;
  expect(spans).toHaveLength(2);

  const httpServerSpan = spans.find(span => span.is_segment);
  expect(httpServerSpan).toEqual(SEGMENT_SPAN);

  const bugtrackSpan = spans.find(span => span.name === 'test-bugtrack-span');
  expect(bugtrackSpan).toEqual({
    attributes: CHILD_SPAN_ATTRIBUTES,
    end_timestamp: expect.any(Number),
    is_segment: false,
    name: 'test-bugtrack-span',
    parent_span_id: httpServerSpan!.span_id,
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
    start_timestamp: expect.any(Number),
    status: 'ok',
    trace_id: httpServerSpan!.trace_id,
  });
});

test('Sends streamed span with OTel tracer.startSpan despite pre-existing provider', async ({ baseURL }) => {
  const spansPromise = collectRequestSpans('/test-otel-span');

  await fetch(`${baseURL}/test-otel-span`);

  const spans = await spansPromise;

  const otelSpan = spans.find(span => span.name === 'test-otel-span');
  expect(otelSpan).toEqual(
    expect.objectContaining({
      name: 'test-otel-span',
      attributes: expect.objectContaining({
        'bugtrack.origin': { type: 'string', value: 'manual' },
      }),
    }),
  );
  // INTERNAL (and other unmapped) kinds must not get a synthetic `otel.span` op
  expect(getSpanOp(otelSpan!)).toBeUndefined();
});

test('Sends streamed span with OTel tracer.startActiveSpan', async ({ baseURL }) => {
  const spansPromise = collectRequestSpans('/test-otel-active-span');

  await fetch(`${baseURL}/test-otel-active-span`);

  const spans = await spansPromise;

  const otelSpan = spans.find(span => span.name === 'test-otel-active-span');
  expect(otelSpan).toEqual(
    expect.objectContaining({
      name: 'test-otel-active-span',
      attributes: expect.objectContaining({
        'bugtrack.origin': { type: 'string', value: 'manual' },
      }),
    }),
  );
  expect(getSpanOp(otelSpan!)).toBeUndefined();
});

test('OTel span appears as child of BugTrack span (interop)', async ({ baseURL }) => {
  const spansPromise = collectRequestSpans('/test-interop');

  await fetch(`${baseURL}/test-interop`);

  const spans = await spansPromise;

  expect(spans).toHaveLength(3);

  const httpServerSpan = spans.find(span => span.is_segment);
  expect(httpServerSpan).toEqual({
    ...SEGMENT_SPAN,
    attributes: {
      ...SEGMENT_SPAN.attributes,
      'url.full': { type: 'string', value: expect.stringMatching(/^http:\/\/localhost:\d+\/test-interop$/) },
      'url.path': { type: 'string', value: '/test-interop' },
    },
  });

  const bugtrackSpan = spans.find(span => span.name === 'bugtrack-parent');
  const otelSpan = spans.find(span => span.name === 'otel-child');

  expect(bugtrackSpan).toEqual({
    attributes: CHILD_SPAN_ATTRIBUTES,
    end_timestamp: expect.any(Number),
    is_segment: false,
    name: 'bugtrack-parent',
    parent_span_id: httpServerSpan!.span_id,
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
    start_timestamp: expect.any(Number),
    status: 'ok',
    trace_id: httpServerSpan!.trace_id,
  });

  // The OTel span is a child of the BugTrack span
  expect(otelSpan).toEqual({
    attributes: {
      ...CHILD_SPAN_ATTRIBUTES,
      'bugtrack.deno_tracer': {
        type: 'boolean',
        value: true,
      },
    },
    end_timestamp: expect.any(Number),
    is_segment: false,
    name: 'otel-child',
    parent_span_id: bugtrackSpan!.span_id,
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
    start_timestamp: expect.any(Number),
    status: 'ok',
    trace_id: httpServerSpan!.trace_id,
  });
  expect(getSpanOp(otelSpan!)).toBeUndefined();
});
