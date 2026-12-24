import { expect, test } from '@playwright/test';
import { getSpanOp, waitForStreamedSpan } from '@bugtrack-internal/test-utils';
import { APP_NAME } from '../constants';

test.describe('client - navigation performance', () => {
  test('should update navigation span for dynamic routes', async ({ page }) => {
    const navigationSpanPromise = waitForStreamedSpan(APP_NAME, span => {
      return span.name === '/performance/with/:param' && getSpanOp(span) === 'navigation' && span.is_segment;
    });

    const pageloadSpanPromise = waitForStreamedSpan(APP_NAME, span => {
      return span.name === '/performance' && getSpanOp(span) === 'pageload' && span.is_segment;
    });

    await page.goto(`/performance`); // pageload
    await pageloadSpanPromise;
    await page.getByRole('link', { name: 'With Param Page' }).click(); // navigation

    const span = await navigationSpanPromise;

    expect(span).toMatchObject({
      span_id: expect.any(String),
      trace_id: expect.any(String),
      start_timestamp: expect.any(Number),
      end_timestamp: expect.any(Number),
      is_segment: true,
      status: 'ok',
    });

    expect(span.attributes).toMatchObject({
      'bugtrack.origin': { value: 'auto.navigation.react_router', type: 'string' },
      'bugtrack.op': { value: 'navigation', type: 'string' },
      'bugtrack.segment.name.source': { value: 'route', type: 'string' },
      'bugtrack.environment': { value: 'qa', type: 'string' },
      'bugtrack.sdk.name': { value: 'bugtrack.javascript.react-router', type: 'string' },
      'bugtrack.sdk.version': { value: expect.any(String), type: 'string' },
      'bugtrack.sdk.integrations': { value: expect.arrayContaining([expect.any(String)]), type: 'array' },
      'url.template': { value: '/performance/with/:param', type: 'string' },
      'url.path': { value: '/performance/with/bugtrack', type: 'string' },
      'url.full': {
        value: expect.stringMatching(/^https?:\/\/localhost:\d+\/performance\/with\/bugtrack$/),
        type: 'string',
      },
    });
  });
});
