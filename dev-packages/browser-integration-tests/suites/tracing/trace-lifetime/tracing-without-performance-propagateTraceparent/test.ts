import { expect } from '@playwright/test';
import { extractTraceparentData } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

const META_TAG_TRACE_ID = '12345678901234567890123456789012';
const META_TAG_PARENT_SPAN_ID = '1234567890123456';
const META_TAG_BAGGAGE =
  'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-public_key=public,bugtrack-release=1.0.0,bugtrack-environment=prod,bugtrack-sample_rand=0.42';

bugtrackTest(
  'outgoing fetch requests have new traceId after navigation (with propagateTraceparent)',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('http://bugtrack-test-site.example/**', route => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    await page.goto(url);

    const requestPromise = page.waitForRequest('http://bugtrack-test-site.example/*');
    await page.locator('#fetchBtn').click();
    const request = await requestPromise;
    const headers = request.headers();

    const bugtrackTraceParentData = extractTraceparentData(headers['bugtrack-trace']);
    // sampling decision is deferred because TwP means we didn't sample any span
    expect(bugtrackTraceParentData).toEqual({
      traceId: META_TAG_TRACE_ID,
      parentSpanId: expect.stringMatching(/^[\da-f]{16}$/),
      parentSampled: undefined,
    });
    expect(headers['baggage']).toBe(META_TAG_BAGGAGE);
    // but traceparent propagates a negative sampling decision because it has no concept of deferred sampling
    expect(headers['traceparent']).toBe(
      `00-${bugtrackTraceParentData?.traceId}-${bugtrackTraceParentData?.parentSpanId}-00`,
    );

    const requestPromise2 = page.waitForRequest('http://bugtrack-test-site.example/*');
    await page.locator('#fetchBtn').click();
    const request2 = await requestPromise2;
    const headers2 = request2.headers();

    const bugtrackTraceParentData2 = extractTraceparentData(headers2['bugtrack-trace']);
    expect(bugtrackTraceParentData2).toEqual(bugtrackTraceParentData);

    await page.goto(`${url}#navigation`);

    const requestPromise3 = page.waitForRequest('http://bugtrack-test-site.example/*');
    await page.locator('#fetchBtn').click();
    const request3 = await requestPromise3;
    const headers3 = request3.headers();

    const bugtrackTraceParentData3 = extractTraceparentData(headers3['bugtrack-trace']);
    // sampling decision is deferred because TwP means we didn't sample any span
    expect(bugtrackTraceParentData3).toEqual({
      traceId: expect.not.stringContaining(bugtrackTraceParentData!.traceId!),
      parentSpanId: expect.not.stringContaining(bugtrackTraceParentData!.parentSpanId!),
      parentSampled: undefined,
    });

    expect(headers3['baggage']).toMatch(
      /bugtrack-environment=production,bugtrack-public_key=public,bugtrack-trace_id=[\da-f]{32}/,
    );
    expect(headers3['baggage']).not.toContain(`bugtrack-trace_id=${META_TAG_TRACE_ID}`);
    // but traceparent propagates a negative sampling decision because it has no concept of deferred sampling
    expect(headers3['traceparent']).toBe(
      `00-${bugtrackTraceParentData3!.traceId}-${bugtrackTraceParentData3!.parentSpanId}-00`,
    );

    const requestPromise4 = page.waitForRequest('http://bugtrack-test-site.example/*');
    await page.locator('#fetchBtn').click();
    const request4 = await requestPromise4;
    const headers4 = request4.headers();

    const bugtrackTraceParentData4 = extractTraceparentData(headers4['bugtrack-trace']);
    expect(bugtrackTraceParentData4).toEqual(bugtrackTraceParentData3);
  },
);

bugtrackTest('outgoing XHR requests have new traceId after navigation', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.route('http://bugtrack-test-site.example/**', route => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({}),
    });
  });

  await page.goto(url);

  const requestPromise = page.waitForRequest('http://bugtrack-test-site.example/*');
  await page.locator('#xhrBtn').click();
  const request = await requestPromise;
  const headers = request.headers();

  // sampling decision is deferred because TwP means we didn't sample any span
  // eslint-disable-next-line regexp/prefer-d
  expect(headers['bugtrack-trace']).toMatch(new RegExp(`^${META_TAG_TRACE_ID}-[0-9a-f]{16}$`));
  expect(headers['baggage']).toBe(META_TAG_BAGGAGE);

  await page.goto(`${url}#navigation`);

  const requestPromise2 = page.waitForRequest('http://bugtrack-test-site.example/*');
  await page.locator('#xhrBtn').click();
  const request2 = await requestPromise2;
  const headers2 = request2.headers();

  // sampling decision is deferred because TwP means we didn't sample any span
  expect(headers2['bugtrack-trace']).toMatch(/^[\da-f]{32}-[\da-f]{16}$/);
  expect(headers2['baggage']).not.toBe(`${META_TAG_TRACE_ID}-${META_TAG_PARENT_SPAN_ID}`);
  expect(headers2['baggage']).toMatch(
    /bugtrack-environment=production,bugtrack-public_key=public,bugtrack-trace_id=[\da-f]{32}/,
  );
  expect(headers2['baggage']).not.toContain(`bugtrack-trace_id=${META_TAG_TRACE_ID}`);
});
