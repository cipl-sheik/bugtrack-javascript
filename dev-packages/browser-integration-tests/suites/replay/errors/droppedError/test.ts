import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser } from '../../../../utils/helpers';
import { getReplaySnapshot, isReplayEvent, shouldSkipReplayTest } from '../../../../utils/replayHelpers';

bugtrackTest.skip(shouldSkipReplayTest());

bugtrackTest(
  '[error-mode] should not start recording if an error occurred when the error was dropped',
  async ({ getLocalTestUrl, page, forceFlushReplay }) => {
    let callsToBugTrack = 0;

    await page.route(/^https:\/\/dsn\.ingest\.bugtrack\.io\//, route => {
      const req = route.request();
      const event = envelopeRequestParser(req);

      if (isReplayEvent(event)) {
        callsToBugTrack++;
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'test-id' }),
      });
    });

    const url = await getLocalTestUrl({ testDir: __dirname, skipDsnRouteHandler: true });

    await page.goto(url);
    await forceFlushReplay();
    expect(callsToBugTrack).toEqual(0);

    await page.locator('#error').click();

    await page.locator('#log').click();
    await forceFlushReplay();

    expect(callsToBugTrack).toEqual(0);

    const replay = await getReplaySnapshot(page);
    expect(replay.recordingMode).toBe('buffer');
  },
);
