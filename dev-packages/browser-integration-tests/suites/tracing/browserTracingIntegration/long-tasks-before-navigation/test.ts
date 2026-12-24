import { BUGTRACK_SEGMENT_ID } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  "doesn't capture long task spans starting before a navigation in the navigation span",
  async ({ browserName, getLocalTestUrl, page }) => {
    // Long tasks only work on chrome
    bugtrackTest.skip(browserName !== 'chromium');
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('**/path/to/script.js', route => route.fulfill({ path: `${__dirname}/assets/script.js` }));

    const allSpans = collectStreamedSpans(page);
    const navigationSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'navigation');

    await page.goto(url);

    await page.locator('#myButton').click();

    const navigationRoot = await navigationSpanPromise;
    await page.evaluate(() => (window as any).BugTrack.flush());
    const spans = allSpans.filter(span => span.attributes[BUGTRACK_SEGMENT_ID]?.value === navigationRoot.span_id);

    const navigationSpan = spans.find(s => getSpanOp(s) === 'navigation');
    expect(navigationSpan).toBeDefined();

    const longTaskSpans = spans.filter(s => getSpanOp(s) === 'ui.long_task');
    expect(longTaskSpans).toHaveLength(0);
  },
);
