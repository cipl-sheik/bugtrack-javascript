import { PAGELOAD, NAVIGATION } from '@bugtrack/conventions/op';
import {
  BUGTRACK_IDLE_SPAN_FINISH_REASON,
  BUGTRACK_SEGMENT_NAME_SOURCE,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, shouldSkipTracingTest, waitForTransactionRequest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('should create a navigation transaction on page navigation', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const pageloadRequestPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === PAGELOAD);
  await page.goto(url);
  const pageloadRequest = envelopeRequestParser<Event>(await pageloadRequestPromise);

  const navigationRequestPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === NAVIGATION);
  await page.goto(`${url}#foo`);
  const navigationRequest = envelopeRequestParser<Event>(await navigationRequestPromise);

  expect(pageloadRequest.contexts?.trace?.op).toBe(PAGELOAD);
  expect(navigationRequest.contexts?.trace?.op).toBe(NAVIGATION);

  expect(navigationRequest.transaction_info?.source).toEqual('url');

  const pageloadTraceId = pageloadRequest.contexts?.trace?.trace_id;
  const navigationTraceId = navigationRequest.contexts?.trace?.trace_id;

  expect(pageloadTraceId).toBeDefined();
  expect(navigationTraceId).toBeDefined();
  expect(pageloadTraceId).not.toEqual(navigationTraceId);

  expect(pageloadRequest.transaction).toEqual('/index.html');
  // Fragment is not in transaction name
  expect(navigationRequest.transaction).toEqual('/index.html');

  expect(pageloadRequest.contexts?.trace?.data).toMatchObject({
    [BUGTRACK_ORIGIN]: 'auto.pageload.browser',
    [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: 1,
    [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
    [BUGTRACK_OP]: PAGELOAD,
    [BUGTRACK_IDLE_SPAN_FINISH_REASON]: 'idleTimeout',
  });
  expect(navigationRequest.contexts?.trace?.data).toMatchObject({
    [BUGTRACK_ORIGIN]: 'auto.navigation.browser',
    [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: 1,
    [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
    [BUGTRACK_OP]: NAVIGATION,
    [BUGTRACK_IDLE_SPAN_FINISH_REASON]: 'idleTimeout',
  });
  expect(pageloadRequest.request).toEqual({
    headers: {
      'User-Agent': expect.any(String),
    },
    url: 'http://bugtrack-test.io/index.html',
  });
  expect(navigationRequest.request).toEqual({
    headers: {
      'User-Agent': expect.any(String),
    },
    url: 'http://bugtrack-test.io/index.html#foo',
  });

  const pageloadSpans = pageloadRequest.spans;
  const navigationSpans = navigationRequest.spans;

  const pageloadSpanId = pageloadRequest.contexts?.trace?.span_id;
  const navigationSpanId = navigationRequest.contexts?.trace?.span_id;

  expect(pageloadSpanId).toBeDefined();
  expect(navigationSpanId).toBeDefined();

  pageloadSpans?.forEach(span =>
    expect(span).toMatchObject({
      parent_span_id: pageloadSpanId,
    }),
  );

  navigationSpans?.forEach(span =>
    expect(span).toMatchObject({
      parent_span_id: navigationSpanId,
    }),
  );

  expect(pageloadSpanId).not.toEqual(navigationSpanId);
});

//
bugtrackTest('should handle pushState with full URL', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const pageloadRequestPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === PAGELOAD);
  const navigationRequestPromise = waitForTransactionRequest(
    page,
    event => event.contexts?.trace?.op === NAVIGATION && event.transaction === '/sub-page',
  );
  const navigationRequestPromise2 = waitForTransactionRequest(
    page,
    event => event.contexts?.trace?.op === NAVIGATION && event.transaction === '/sub-page-2',
  );

  await page.goto(url);
  await pageloadRequestPromise;

  await page.evaluate("window.history.pushState({}, '', `${window.location.origin}/sub-page`);");

  const navigationRequest = envelopeRequestParser(await navigationRequestPromise);

  expect(navigationRequest.transaction).toEqual('/sub-page');

  expect(navigationRequest.contexts?.trace?.data).toMatchObject({
    [BUGTRACK_ORIGIN]: 'auto.navigation.browser',
    [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: 1,
    [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
    [BUGTRACK_OP]: NAVIGATION,
    [BUGTRACK_IDLE_SPAN_FINISH_REASON]: 'idleTimeout',
  });
  expect(navigationRequest.request).toEqual({
    headers: {
      'User-Agent': expect.any(String),
    },
    url: 'http://bugtrack-test.io/sub-page',
  });

  await page.evaluate("window.history.pushState({}, '', `${window.location.origin}/sub-page-2`);");

  const navigationRequest2 = envelopeRequestParser(await navigationRequestPromise2);

  expect(navigationRequest2.transaction).toEqual('/sub-page-2');

  expect(navigationRequest2.contexts?.trace?.data).toMatchObject({
    [BUGTRACK_ORIGIN]: 'auto.navigation.browser',
    [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: 1,
    [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
    [BUGTRACK_OP]: NAVIGATION,
    [BUGTRACK_IDLE_SPAN_FINISH_REASON]: 'idleTimeout',
  });
  expect(navigationRequest2.request).toEqual({
    headers: {
      'User-Agent': expect.any(String),
    },
    url: 'http://bugtrack-test.io/sub-page-2',
  });
});
