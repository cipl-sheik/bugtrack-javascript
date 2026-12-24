import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getReplaySnapshot, shouldSkipReplayTest, waitForReplayRunning } from '../../../../utils/replayHelpers';

bugtrackTest.skip(shouldSkipReplayTest());

bugtrackTest(
  '[error-mode] should not flush if error event is ignored in beforeErrorSampling',
  async ({ getLocalTestUrl, page, browserName, forceFlushReplay }) => {
    // Skipping this in webkit because it is flakey there
    if (browserName === 'webkit') {
      bugtrackTest.skip();
    }

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);
    await waitForReplayRunning(page);

    await page.locator('#drop').click();
    await forceFlushReplay();

    expect(await getReplaySnapshot(page)).toEqual(
      expect.objectContaining({
        _isEnabled: true,
        _isPaused: false,
        recordingMode: 'buffer',
      }),
    );
  },
);
