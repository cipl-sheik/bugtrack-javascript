import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'should attach `bugtrack-trace` header to tracing without performance (TWP) fetch requests',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const requests = (
      await Promise.all([
        page.goto(url),
        Promise.all([0, 1, 2].map(idx => page.waitForRequest(`http://bugtrack-test-site.example/${idx}`))),
      ])
    )[1];

    expect(requests).toHaveLength(3);

    const request1 = requests[0];
    const requestHeaders1 = request1.headers();
    expect(requestHeaders1).toMatchObject({
      'bugtrack-trace': expect.stringMatching(/^([a-f\d]{32})-([a-f\d]{16})$/),
      baggage: expect.any(String),
    });

    const request2 = requests[1];
    const requestHeaders2 = request2.headers();
    expect(requestHeaders2).toMatchObject({
      'bugtrack-trace': expect.stringMatching(/^([a-f\d]{32})-([a-f\d]{16})$/),
      baggage: expect.any(String),
      'x-test-header': 'existing-header',
    });

    const request3 = requests[2];
    const requestHeaders3 = request3.headers();
    expect(requestHeaders3).toMatchObject({
      'bugtrack-trace': expect.stringMatching(/^([a-f\d]{32})-([a-f\d]{16})$/),
      baggage: expect.any(String),
    });
  },
);
