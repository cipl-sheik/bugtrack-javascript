import { expect } from '@playwright/test';
import { extractTraceparentData } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'attaches traceparent header to tracing without performance (TWP) fetch requests, if `propagateTraceparent` is true',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const [, request0, request1] = await Promise.all([
      page.goto(url),
      page.waitForRequest('http://bugtrack-test-site.example/0'),
      page.waitForRequest('http://bugtrack-test-site.example/1'),
    ]);

    const requestHeaders0 = request0.headers();

    const traceparentData = extractTraceparentData(requestHeaders0['bugtrack-trace']);
    expect(traceparentData).toMatchObject({
      traceId: expect.stringMatching(/^([a-f\d]{32})$/),
      parentSpanId: expect.stringMatching(/^([a-f\d]{16})$/),
      parentSampled: undefined,
    });

    expect(requestHeaders0).toMatchObject({
      'bugtrack-trace': `${traceparentData?.traceId}-${traceparentData?.parentSpanId}`,
      baggage: expect.stringContaining(`bugtrack-trace_id=${traceparentData?.traceId}`),
      traceparent: `00-${traceparentData?.traceId}-${traceparentData?.parentSpanId}-00`,
    });

    const requestHeaders1 = request1.headers();
    expect(requestHeaders1).toMatchObject({
      'bugtrack-trace': `${traceparentData?.traceId}-${traceparentData?.parentSpanId}`,
      baggage: expect.stringContaining(`bugtrack-trace_id=${traceparentData?.traceId}`),
      traceparent: `00-${traceparentData?.traceId}-${traceparentData?.parentSpanId}-00`,
    });

    expect(requestHeaders1['bugtrack-trace']).toBe(requestHeaders0['bugtrack-trace']);
    expect(requestHeaders1['baggage']).toBe(requestHeaders0['baggage']);
    expect(requestHeaders1['traceparent']).toBe(requestHeaders0['traceparent']);
  },
);
