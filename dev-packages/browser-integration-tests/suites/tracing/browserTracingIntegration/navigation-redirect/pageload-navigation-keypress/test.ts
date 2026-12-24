import { BUGTRACK_SEGMENT_ID, BUGTRACK_OP } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  "doesn't create a navigation.redirect span if a keypress happened before navigation",
  async ({ getLocalTestUrl, page }) => {
    const allSpans = collectStreamedSpans(page);
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');
    const navigationSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'navigation');

    await page.goto(url);
    await page.focus('#btn1');
    await page.keyboard.press('Enter');

    const pageloadSpan = await pageloadSpanPromise;
    await page.evaluate(() => (window as any).BugTrack.flush());
    // Ensure a navigation span is sent, too
    await navigationSpanPromise;

    const spans = allSpans.filter(span => span.attributes[BUGTRACK_SEGMENT_ID]?.value === pageloadSpan.span_id);

    expect(spans).not.toContainEqual(
      expect.objectContaining({
        attributes: expect.objectContaining({ [BUGTRACK_OP]: { type: 'string', value: 'navigation.redirect' } }),
      }),
    );
  },
);
