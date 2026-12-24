import { expect, test } from '@playwright/test';
import { getSpanOp, waitForStreamedSpan } from '@bugtrack-internal/test-utils';

for (const locale of ['en', 'ar']) {
  test(`should create consistent parameterized span for i18n routes - locale: ${locale}`, async ({ page }) => {
    const spanPromise = waitForStreamedSpan('nextjs-16', span => {
      return span.name === '/:locale/i18n-test' && getSpanOp(span) === 'pageload' && span.is_segment;
    });

    await page.goto(`/${locale}/i18n-test`);

    const span = await spanPromise;

    expect(span.name).toBe('/:locale/i18n-test');
    expect(span.attributes).toMatchObject({
      'bugtrack.op': { value: 'pageload', type: 'string' },
      'bugtrack.origin': { value: 'auto.pageload.nextjs.app_router_instrumentation', type: 'string' },
      'bugtrack.segment.name.source': { value: 'route', type: 'string' },
    });
  });
}
