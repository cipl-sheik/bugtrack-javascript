import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../utils/fixtures';
import { shouldSkipReplayTest } from '../../../utils/replayHelpers';

bugtrackTest.skip(shouldSkipReplayTest());

bugtrackTest('exceptions within rrweb and re-thrown and annotated', async ({ getLocalTestUrl, page, browserName }) => {
  if (browserName !== 'chromium') {
    bugtrackTest.skip();
  }

  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.goto(url);

  expect(
    await page.evaluate(() => {
      try {
        const s = new CSSStyleSheet();
        s.insertRule('body::-ms-expand{display: none}');
        s.insertRule('body {background-color: #fff;}');
        return s.cssRules.length;
      } catch {
        return false;
      }
    }),
  ).toBe(false);

  expect(
    await page.evaluate(() => {
      const s = new CSSStyleSheet();
      s.insertRule('body {background-color: #fff;}');
      return s.cssRules.length;
    }),
  ).toBe(1);
});
