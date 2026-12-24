import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { startCountingEnvelopes } from '../../../../utils/helpers';

bugtrackTest('drops error events when sampleRate is the string "0"', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const getErrorCount = startCountingEnvelopes(page, 'event');

  await page.goto(url);
  await page.waitForFunction('window._testDone');
  await page.evaluate('window.BugTrack.getClient().flush()');

  expect(getErrorCount()).toBe(0);
});
