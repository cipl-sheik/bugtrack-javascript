import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  "instrumentation doesn't override manually added traceparent header, if `propagateTraceparent` is true",
  async ({ getLocalTestUrl, page }) => {
    const requestPromise = page.waitForRequest('http://bugtrack-test-site.example/api/test/');

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const request = await requestPromise;

    const headers = await request.allHeaders();

    expect(headers['bugtrack-trace']).toBe('abc-123-1');
    expect(headers.baggage).toBe('bugtrack-trace_id=abc');
    expect(headers.traceparent).toBe('00-abc-123-01');
  },
);
