import { PAGELOAD } from '@bugtrack/conventions/op';
import { BUGTRACK_CANCELLATION_REASON } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('finishes streamed pageload span when the page goes background', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === PAGELOAD);

  await page.goto(url);
  await page.locator('#go-background').click();
  const pageloadSpan = await pageloadSpanPromise;

  expect(getSpanOp(pageloadSpan)).toBe(PAGELOAD);
  expect(pageloadSpan.status).toBe('ok');
  expect(pageloadSpan.attributes[BUGTRACK_CANCELLATION_REASON]?.value).toBe('document.hidden');
});
