import { expect, test } from '@playwright/test';
import { getSpanOp, waitForStreamedSpan } from '@bugtrack-internal/test-utils';
import { APP_NAME } from '../constants';

test.describe('server - performance', () => {
  test('should send server span on pageload', async ({ page }) => {
    const spanPromise = waitForStreamedSpan(APP_NAME, span => {
      return span.name === 'GET /performance' && span.is_segment;
    });

    await page.goto(`/performance`);

    const span = await spanPromise;

    expect(span).toMatchObject({
      span_id: expect.any(String),
      trace_id: expect.any(String),
      start_timestamp: expect.any(Number),
      end_timestamp: expect.any(Number),
      is_segment: true,
    });

    expect(getSpanOp(span)).toBe('http.server');
    expect(span.attributes).toMatchObject({
      'bugtrack.op': { value: 'http.server', type: 'string' },
      'bugtrack.origin': { value: 'auto.http.react_router.request_handler', type: 'string' },
      'bugtrack.segment.name.source': { value: 'route', type: 'string' },
      'bugtrack.environment': { value: 'qa', type: 'string' },
      'bugtrack.sdk.name': { value: 'bugtrack.javascript.react-router', type: 'string' },
      'bugtrack.sdk.version': { value: expect.any(String), type: 'string' },
      'bugtrack.sdk.integrations': { value: expect.arrayContaining([expect.any(String)]), type: 'array' },
      'url.full': { value: expect.stringContaining('/performance'), type: 'string' },
    });
  });

  test('should send server span on parameterized route', async ({ page }) => {
    const spanPromise = waitForStreamedSpan(APP_NAME, span => {
      return (
        span.name === 'GET /performance/with/:param' &&
        String(span.attributes['url.full']?.value).endsWith('/performance/with/some-param') &&
        span.is_segment
      );
    });

    await page.goto(`/performance/with/some-param`);

    const span = await spanPromise;

    expect(span).toMatchObject({
      span_id: expect.any(String),
      trace_id: expect.any(String),
      start_timestamp: expect.any(Number),
      end_timestamp: expect.any(Number),
      is_segment: true,
    });

    expect(getSpanOp(span)).toBe('http.server');
    expect(span.attributes).toMatchObject({
      'bugtrack.op': { value: 'http.server', type: 'string' },
      'bugtrack.origin': { value: 'auto.http.react_router.request_handler', type: 'string' },
      'bugtrack.segment.name.source': { value: 'route', type: 'string' },
      'bugtrack.environment': { value: 'qa', type: 'string' },
      'bugtrack.sdk.name': { value: 'bugtrack.javascript.react-router', type: 'string' },
      'bugtrack.sdk.version': { value: expect.any(String), type: 'string' },
      'bugtrack.sdk.integrations': { value: expect.arrayContaining([expect.any(String)]), type: 'array' },
      'url.full': { value: expect.stringContaining('/performance/with/some-param'), type: 'string' },
    });
  });
});
