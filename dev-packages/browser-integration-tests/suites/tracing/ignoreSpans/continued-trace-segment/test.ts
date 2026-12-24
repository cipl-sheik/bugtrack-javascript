import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest, waitForTracingHeadersOnUrl } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'ignoring a trace-continued, positively sampled segment span propagates a negative sampling decision when propagating it',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://bugtrack-test-external.io');

    await page.goto(url);
    await page.locator('#fetch').click();

    const { baggage, bugtrackTrace } = await tracingHeadersPromise;
    expect(bugtrackTrace).toMatch(/12345678901234567890123456789012-[\da-f]{16}-0/);
    expect(baggage).toEqual(
      'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-sample_rate=1,bugtrack-sampled=false,bugtrack-public_key=public,bugtrack-sample_rand=0.5',
    );
  },
);
