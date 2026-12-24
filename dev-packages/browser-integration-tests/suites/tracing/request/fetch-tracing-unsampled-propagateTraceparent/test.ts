import { expect } from '@playwright/test';
import { extractTraceparentData } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'attaches traceparent header to unsampled fetch requests if `propagateTraceparent` is true',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const [, request] = await Promise.all([page.goto(url), page.waitForRequest('http://bugtrack-test-site.example/0')]);

    const requestHeaders = request.headers();

    const traceparentData = extractTraceparentData(requestHeaders['bugtrack-trace']);
    expect(traceparentData).toMatchObject({
      traceId: expect.stringMatching(/^([a-f\d]{32})$/),
      parentSpanId: expect.stringMatching(/^([a-f\d]{16})$/),
      parentSampled: false,
    });

    expect(requestHeaders).toMatchObject({
      'bugtrack-trace': `${traceparentData?.traceId}-${traceparentData?.parentSpanId}-0`,
      traceparent: `00-${traceparentData?.traceId}-${traceparentData?.parentSpanId}-00`,
      baggage: expect.stringContaining(`bugtrack-trace_id=${traceparentData?.traceId}`),
    });
  },
);
