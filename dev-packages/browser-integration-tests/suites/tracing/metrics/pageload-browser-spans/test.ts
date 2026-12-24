import { PAGELOAD, BROWSER, BROWSER_LOAD_EVENT, BROWSER_REQUEST, BROWSER_RESPONSE } from '@bugtrack/conventions/op';
import { URL_FULL } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('adds browser performance spans to the pageload segment', async ({ getLocalTestUrl, page }) => {
  const spans = collectStreamedSpans(page);
  const pageloadPromise = waitForStreamedSpan(page, span => span.is_segment && getSpanOp(span) === PAGELOAD);
  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);
  const pageload = await pageloadPromise;
  await page.evaluate(() => (window as any).BugTrack.flush());

  const browserSpans = spans.filter(span => getSpanOp(span)?.startsWith(BROWSER));
  expect(browserSpans.length).toBeGreaterThanOrEqual(4);
  [
    { op: BROWSER_LOAD_EVENT, name: 'Load event' },
    { op: BROWSER_REQUEST, name: 'Request' },
    { op: BROWSER_RESPONSE, name: 'Response' },
  ].forEach(({ op, name }) => {
    const matches = browserSpans.filter(span => getSpanOp(span) === op);
    expect(matches).toHaveLength(1);
    expect(matches[0].name).toBe(name);
    expect(matches[0].attributes[URL_FULL]).toEqual({ type: 'string', value: page.url() });
    expect(matches[0].parent_span_id).toBe(pageload.span_id);
    expect(matches[0].trace_id).toBe(pageload.trace_id);
  });
});
