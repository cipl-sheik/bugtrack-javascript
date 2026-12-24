import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'should attach `bugtrack-trace` and `baggage` header to request matching tracePropagationTargets',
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

      expect(requestHeaders).toMatchObject({
        'bugtrack-trace': expect.any(String),
        baggage: expect.any(String),
      });
    }
  },
);
