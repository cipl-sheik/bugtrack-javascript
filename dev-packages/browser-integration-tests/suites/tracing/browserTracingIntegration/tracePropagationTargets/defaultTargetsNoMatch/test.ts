import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  "doesn't attach `bugtrack-trace` and `baggage` or `traceparent` (if `propagateTraceparent` is true) header to cross-origin requests when no tracePropagationTargets are defined",
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const requests = (
      await Promise.all([
        page.goto(url),
        Promise.all([0, 1, 2].map(idx => page.waitForRequest(`http://bugtrack-test-site.example/${idx}`))),
      ])
    )[1];

    expect(requests).toHaveLength(3);

    for (const request of requests) {
      const requestHeaders = request.headers();
      expect(requestHeaders).not.toMatchObject({
        'bugtrack-trace': expect.any(String),
        baggage: expect.any(String),
        traceparent: expect.any(String),
      });
    }
  },
);
