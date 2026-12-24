import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  "instrumentation doesn't override manually added traceparent header, if `propagateTraceparent` is true",
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const requestPromise = page.waitForRequest('http://bugtrack-test-site.example/1');

    await page.goto(url);

    const request = await requestPromise;

    const requestHeaders = request.headers();
    expect(requestHeaders).toMatchObject({
      'bugtrack-trace': '123-abc-1',
      baggage: 'bugtrack-release=1.1.1,  bugtrack-trace_id=123',
      'x-test-header': 'existing-header',
      traceparent: '00-123-abc-01',
    });
  },
);
