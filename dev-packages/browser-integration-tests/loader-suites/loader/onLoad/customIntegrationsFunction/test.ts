import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';

bugtrackTest(
  'should not add default integrations if integrations function is provided',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    await page.goto(url);

    await page.waitForFunction(() => {
      return (window as any).__bugtrackLoaded;
    });

    const hasCustomIntegration = await page.evaluate(() => {
      return !!(window as any).BugTrack.getClient().getIntegrationByName('CustomIntegration');
    });

    const hasReplay = await page.evaluate(() => {
      return !!(window as any).BugTrack.getClient().getIntegrationByName('Replay');
    });
    const hasBrowserTracing = await page.evaluate(() => {
      return !!(window as any).BugTrack.getClient().getIntegrationByName('BrowserTracing');
    });

    expect(hasCustomIntegration).toEqual(true);
    expect(hasReplay).toEqual(false);
    expect(hasBrowserTracing).toEqual(false);
  },
);
