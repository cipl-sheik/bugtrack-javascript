import { expect } from '@playwright/test';
import { TRACEPARENT_REGEXP } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('merges `baggage` headers of pre-existing non-bugtrack XHR requests', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const requestPromise = page.waitForRequest('http://bugtrack-test-site.example/1');

  await page.goto(url);

  const request = await requestPromise;

  const requestHeaders = request.headers();
  expect(requestHeaders).toMatchObject({
    'bugtrack-trace': expect.stringMatching(TRACEPARENT_REGEXP),
    baggage: expect.stringMatching(/^someVendor-foo=bar, bugtrack-.*$/),
    'x-test-header': 'existing-header',
  });
});
