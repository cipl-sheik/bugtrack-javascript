import { expect } from '@playwright/test';
import { extractTraceparentData } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'attaches traceparent header to unsampled xhr requests, if `propagateTraceparent` is true',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const [, request] = await Promise.all([page.goto(url), page.waitForRequest('http://bugtrack-test-site.example/0')]);

    const requestHeaders1 = request.headers();
    const traceparentData = extractTraceparentData(requestHeaders1['bugtrack-trace']);
    expect(requestHeaders1).toMatchObject({
      'bugtrack-trace': `${traceparentData?.traceId}-${traceparentData?.parentSpanId}-0`,
      baggage: expect.stringContaining(`bugtrack-trace_id=${traceparentData?.traceId}`),
      traceparent: `00-${traceparentData?.traceId}-${traceparentData?.parentSpanId}-00`,
    });
  },
);
