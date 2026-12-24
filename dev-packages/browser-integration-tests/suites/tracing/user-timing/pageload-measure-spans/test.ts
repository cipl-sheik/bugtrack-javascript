import { URL_FULL, BUGTRACK_OP, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('clamps pre-SDK measures to the document request start', async ({ getLocalTestUrl, page }) => {
  const spans = collectStreamedSpans(page);
  const pageloadPromise = waitForStreamedSpan(page, span => span.is_segment && getSpanOp(span) === 'pageload');
  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);
  const pageload = await pageloadPromise;
  await page.evaluate(() => (window as any).BugTrack.flush());

  const browserSpans = spans.filter(span => getSpanOp(span)?.startsWith('browser'));
  expect(browserSpans.length).toBeGreaterThanOrEqual(4);
  const request = browserSpans.find(span => getSpanOp(span) === 'browser.request')!;
  expect(request.name).toBe('Request');
  expect(request.attributes[URL_FULL]).toEqual({ type: 'string', value: page.url() });
  const measures = spans.filter(span => getSpanOp(span) === 'measure');
  expect(measures).toHaveLength(1);
  const measure = measures[0];
  expect(measure.parent_span_id).toBe(pageload.span_id);
  expect(request.start_timestamp).toBeLessThanOrEqual(measure.start_timestamp);
  expect(measure.attributes).toMatchObject({
    'bugtrack.browser.measure_happened_before_request': { type: 'boolean', value: true },
    'bugtrack.browser.measure_start_time': {
      type: expect.stringMatching(/^(double|integer)$/),
      value: expect.any(Number),
    },
    [BUGTRACK_OP]: { type: 'string', value: 'measure' },
    [BUGTRACK_ORIGIN]: { type: 'string', value: 'auto.browser.user_timing.measure' },
  });
});
