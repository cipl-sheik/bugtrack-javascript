import { BUGTRACK_ORIGIN, BUGTRACK_OP, URL_DOMAIN } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'sends http.client span for fetch requests without an active span with default span streaming',
  async ({ getLocalTestUrl, page }) => {
    await page.route('http://bugtrack-test-site.example/api/test', route => {
      route.fulfill({
        status: 200,
        body: 'ok',
        headers: { 'Content-Type': 'text/plain' },
      });
    });

    const url = await getLocalTestUrl({ testDir: __dirname });

    const spanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'http.client');

    await page.goto(url);

    const span = await spanPromise;

    expect(span.is_segment).toBe(true);
    expect(span).not.toHaveProperty('parent_span_id');
    expect(span.name).toBe('GET bugtrack-test-site.example');
    expect(span.attributes[BUGTRACK_ORIGIN]).toEqual({ type: 'string', value: 'auto.http.browser' });
    expect(span.attributes[BUGTRACK_OP]).toEqual({ type: 'string', value: 'http.client' });
    expect(span.attributes[URL_DOMAIN]).toEqual({ type: 'string', value: 'bugtrack-test-site.example' });
  },
);
