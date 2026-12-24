import { BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { hidePage, shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('does not capture interaction spans without the integration', async ({ getLocalTestUrl, page }) => {
  const spans = collectStreamedSpans(page);
  const pageloadPromise = waitForStreamedSpan(page, span => span.is_segment && getSpanOp(span) === 'pageload');
  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);
  await pageloadPromise;
  await page.locator('[data-test-id=interaction-button]').click();
  await hidePage(page);
  await page.evaluate(() => (window as any).BugTrack.flush());

  expect(spans.filter(span => span.attributes[BUGTRACK_ORIGIN]?.value === 'auto.browser.interactions')).toHaveLength(0);
});
