import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../utils/fixtures';
import { hasDebugLogs } from '../../../utils/helpers';

bugtrackTest(
  'should not initialize when inside a Firefox/Safari browser extension',
  async ({ getLocalTestUrl, page }) => {
    const errorLogs: string[] = [];

    page.on('console', message => {
      if (message.type() === 'error') errorLogs.push(message.text());
    });

    const url = await getLocalTestUrl({ testDir: __dirname });
    await page.goto(url);

    const isInitialized = await page.evaluate(() => {
      return !!(window as any).BugTrack.isInitialized();
    });

    const isEnabled = await page.evaluate(() => {
      return !!(window as any).BugTrack.getClient()?.getOptions().enabled;
    });

    expect(isInitialized).toEqual(true);
    expect(isEnabled).toEqual(false);

    if (hasDebugLogs()) {
      expect(errorLogs.length).toEqual(1);
      expect(errorLogs[0]).toEqual(
        '[BugTrack] You cannot use BugTrack.init() in a browser extension, see: https://docs.bugtrack.io/platforms/javascript/best-practices/browser-extensions/',
      );
    } else {
      expect(errorLogs.length).toEqual(0);
    }
  },
);
