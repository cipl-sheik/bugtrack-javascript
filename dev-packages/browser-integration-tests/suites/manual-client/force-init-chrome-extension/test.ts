import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../utils/fixtures';

bugtrackTest(
  'initializes inside a Chrome browser extension if `skipBrowserExtensionCheck` is set',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    await page.goto(url);

    const isInitialized = await page.evaluate(() => {
      return !!(window as any).BugTrack.isInitialized();
    });

    expect(isInitialized).toBe(true);
  },
);
