import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest, shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  "doesn't capture long task spans starting before a navigation in the navigation transaction",
  async ({ browserName, getLocalTestUrl, page }) => {
    // Long tasks only work on chrome
    if (browserName !== 'chromium') {
      bugtrackTest.skip();
    }
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('**/path/to/script.js', route => route.fulfill({ path: `${__dirname}/assets/script.js` }));

    await page.goto(url);

    const navigationTransactionEventPromise = getFirstBugTrackEnvelopeRequest<Event>(page);

    await page.locator('#myButton').click();

    const navigationTransactionEvent = await navigationTransactionEventPromise;

    expect(navigationTransactionEvent.contexts?.trace?.op).toBe('navigation');

    const longTaskSpans = navigationTransactionEvent?.spans?.filter(span => span.op === 'ui.long_task');
    expect(longTaskSpans).toHaveLength(0);
  },
);
