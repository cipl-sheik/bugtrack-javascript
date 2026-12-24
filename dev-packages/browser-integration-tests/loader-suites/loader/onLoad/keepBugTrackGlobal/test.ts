import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequestOnUrl } from '../../../../utils/helpers';

bugtrackTest('keeps data on window.BugTrack intact', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const req = await waitForErrorRequestOnUrl(page, url);

  const eventData = envelopeRequestParser(req);

  expect(eventData.message).toBe('Test exception');

  const customThingy = await page.evaluate('window.BugTrack._customThingOnBugTrack');
  expect(customThingy).toBe('customThingOnBugTrack');
});
