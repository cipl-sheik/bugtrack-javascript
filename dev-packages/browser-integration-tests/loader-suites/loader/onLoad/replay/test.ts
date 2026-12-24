import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getReplayEvent, shouldSkipReplayTest, waitForReplayRequest } from '../../../../utils/replayHelpers';

bugtrackTest('should capture a replay', async ({ getLocalTestUrl, page }) => {
  if (shouldSkipReplayTest()) {
    bugtrackTest.skip();
  }

  const req = waitForReplayRequest(page);

  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);

  const eventData = getReplayEvent(await req);

  expect(eventData).toBeDefined();
  expect(eventData.segment_id).toBe(0);
});
