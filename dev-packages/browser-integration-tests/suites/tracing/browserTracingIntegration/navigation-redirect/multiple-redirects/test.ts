import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../../utils/spanUtils';
import {
  BUGTRACK_IDLE_SPAN_FINISH_REASON,
  USER_AGENT_ORIGINAL,
  BUGTRACK_SEGMENT_ID,
  BUGTRACK_SEGMENT_NAME,
  BUGTRACK_SEGMENT_NAME_SOURCE,
  URL_FULL,
  URL_PATH,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'creates a pageload and navigation root spans each with multiple navigation.redirect childspans',
  async ({ getLocalTestUrl, page }) => {
    const allSpans = collectStreamedSpans(page);
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');
    const navigationSpanPromise = waitForStreamedSpan(
      page,
      span => getSpanOp(span) === 'navigation' && span.attributes[URL_PATH]?.value === '/next-page',
    );

    await page.goto(url);

    const pageloadSpan = await pageloadSpanPromise;
    const navigationSpan = await navigationSpanPromise;
    await page.evaluate(() => (window as any).BugTrack.flush());

    expect(getSpanOp(pageloadSpan)).toBe('pageload');

    expect(pageloadSpan.attributes).toMatchObject({
      [BUGTRACK_ORIGIN]: { type: 'string', value: 'auto.pageload.browser' },
      [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: { type: 'integer', value: 1 },
      [BUGTRACK_SEGMENT_NAME_SOURCE]: { type: 'string', value: 'url' },
      [BUGTRACK_OP]: { type: 'string', value: 'pageload' },
      [BUGTRACK_IDLE_SPAN_FINISH_REASON]: { type: 'string', value: 'cancelled' },
    });

    expect(pageloadSpan.attributes).toMatchObject({
      [USER_AGENT_ORIGINAL]: { type: 'string', value: expect.any(String) },
      [URL_FULL]: { type: 'string', value: 'http://bugtrack-test.io/index.html' },
    });

    const spans = allSpans.filter(span => span.attributes[BUGTRACK_SEGMENT_ID]?.value === pageloadSpan.span_id);

    const redirectSpans = spans.filter(span => getSpanOp(span) === 'navigation.redirect');
    expect(redirectSpans).toHaveLength(3);

    redirectSpans.forEach(redirectSpan => {
      expect(redirectSpan?.end_timestamp).toEqual(redirectSpan?.start_timestamp);
      expect(redirectSpan).toMatchObject({
        attributes: {
          [BUGTRACK_OP]: { type: 'string', value: 'navigation.redirect' },
          [BUGTRACK_ORIGIN]: { type: 'string', value: 'auto.navigation.browser' },
          [BUGTRACK_SEGMENT_ID]: { type: 'string', value: pageloadSpan.span_id },
          [BUGTRACK_SEGMENT_NAME]: { type: 'string', value: 'Pageload' },
          [URL_FULL]: { type: 'string', value: expect.any(String) },
          [URL_PATH]: { type: 'string', value: expect.any(String) },
        },
        name: 'Navigation',
        is_segment: false,
        status: 'ok',
        parent_span_id: pageloadSpan.span_id,
        span_id: expect.any(String),
        start_timestamp: expect.any(Number),
        end_timestamp: expect.any(Number),
        trace_id: expect.any(String),
      });
    });

    expect(getSpanOp(navigationSpan)).toBe('navigation');
    expect(navigationSpan.name).toEqual('Navigation');
    expect(navigationSpan.attributes[URL_PATH]?.value).toEqual('/next-page');

    // 2 subsequent redirects belonging to the navigation root span
    expect(
      allSpans
        .filter(span => span.attributes[BUGTRACK_SEGMENT_ID]?.value === navigationSpan.span_id)
        .filter(span => getSpanOp(span) === 'navigation.redirect'),
    ).toHaveLength(2);
  },
);
