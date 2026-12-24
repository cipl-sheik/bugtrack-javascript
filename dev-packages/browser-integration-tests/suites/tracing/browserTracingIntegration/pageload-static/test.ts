import { PAGELOAD } from '@bugtrack/conventions/op';
import {
  BUGTRACK_IDLE_SPAN_FINISH_REASON,
  BUGTRACK_SEGMENT_NAME_SOURCE,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE } from '@bugtrack/browser';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, shouldSkipTracingTest, waitForTransactionRequest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('creates a pageload transaction with url as source', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const pageloadRequestPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === PAGELOAD);
  await page.goto(url);
  const eventData = envelopeRequestParser<Event>(await pageloadRequestPromise);
  const timeOrigin = await page.evaluate<number>('window._testBaseTimestamp');

  const { start_timestamp: startTimestamp } = eventData;

  const traceContextData = eventData.contexts?.trace?.data;

  expect(startTimestamp).toBeCloseTo(timeOrigin, 1);

  expect(traceContextData).toMatchObject({
    [BUGTRACK_ORIGIN]: 'auto.pageload.browser',
    [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: 1,
    [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
    [BUGTRACK_OP]: PAGELOAD,
    [BUGTRACK_IDLE_SPAN_FINISH_REASON]: 'idleTimeout',
  });

  expect(eventData.contexts?.trace?.op).toBe(PAGELOAD);
  expect(eventData.spans?.length).toBeGreaterThan(0);
  expect(eventData.transaction_info?.source).toEqual('url');
});
