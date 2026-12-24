import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';

bugtrackTest(
  "doesn't crash if older SDKs access `hub.isOlderThan` on the global object",
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    await page.goto(url);

    await expect(page.locator('#olderThan')).toHaveText('false');
  },
);
