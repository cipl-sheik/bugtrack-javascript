import { URL_PATH, BUGTRACK_SEGMENT_ID, BUGTRACK_OP } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'creates a navigation root span and redirect child span if no click happened within the last 1.5s',
  async ({ getLocalTestUrl, page }) => {
    const allSpans = collectStreamedSpans(page);
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');
    const navigationSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'navigation');

    await page.goto(url);

    await pageloadSpanPromise;

    // Now trigger navigation (since no span is active), and then a redirect in the navigation, with
    await page.click('#btn1');

    const navigationSpan = await navigationSpanPromise;
    await page.evaluate(() => (window as any).BugTrack.flush());

    expect(getSpanOp(navigationSpan)).toBe('navigation');
    expect(navigationSpan.name).toEqual('Navigation');
    expect(navigationSpan.attributes[URL_PATH]?.value).toEqual('/sub-page');

    const spans = allSpans.filter(span => span.attributes[BUGTRACK_SEGMENT_ID]?.value === navigationSpan.span_id);

    expect(spans).toContainEqual(
      expect.objectContaining({
        name: 'Navigation',
        attributes: expect.objectContaining({
          [BUGTRACK_OP]: { type: 'string', value: 'navigation.redirect' },
          [URL_PATH]: { type: 'string', value: '/sub-page-redirect' },
        }),
      }),
    );
  },
);
