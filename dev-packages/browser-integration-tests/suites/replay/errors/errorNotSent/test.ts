import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getEnvelopeType } from '../../../../utils/helpers';
import { getReplaySnapshot, shouldSkipReplayTest } from '../../../../utils/replayHelpers';

bugtrackTest.skip(shouldSkipReplayTest());

bugtrackTest(
  '[error-mode] should handle errors that result in API error response',
  async ({ getLocalTestUrl, page, forceFlushReplay }) => {
    let callsToBugTrack = 0;

    await page.route(/^https:\/\/dsn\.ingest\.bugtrack\.io\//, route => {
      if (getEnvelopeType(route.request()) !== 'client_report') {
        callsToBugTrack++;
      }

      return route.fulfill({
        status: 422,
        contentType: 'application/json',
      });
    });

    const url = await getLocalTestUrl({ testDir: __dirname, skipDsnRouteHandler: true });

    await page.goto(url);
    await forceFlushReplay();
    expect(callsToBugTrack).toEqual(0);

    await page.locator('#error').click();

    await page.locator('#log').click();
    await forceFlushReplay();

    // Only sent once, but since API failed we do not go into session mode
    expect(callsToBugTrack).toEqual(1);

    const replay = await getReplaySnapshot(page);
    expect(replay.recordingMode).toBe('buffer');
  },
);
