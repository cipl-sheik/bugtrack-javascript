import {
  BUGTRACK_IDLE_SPAN_FINISH_REASON,
  BUGTRACK_SEGMENT_NAME_SOURCE,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE } from '@bugtrack/browser';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { envelopeRequestParser, shouldSkipTracingTest, waitForTransactionRequest } from '../../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'waits for BugTrack.reportPageLoaded() to be called when `enableReportPageLoaded` is true',
  async ({ getLocalTestUrl, page }) => {
    const pageloadEventPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === 'pageload');

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const eventData = envelopeRequestParser(await pageloadEventPromise);

    const traceContextData = eventData.contexts?.trace?.data;
    const spanDurationSeconds = eventData.timestamp! - eventData.start_timestamp!;

    expect(traceContextData).toMatchObject({
      [BUGTRACK_ORIGIN]: 'auto.pageload.browser',
      [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: 1,
      [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
      [BUGTRACK_OP]: 'pageload',
      [BUGTRACK_IDLE_SPAN_FINISH_REASON]: 'reportPageLoaded',
    });

    // We wait for 2.5 seconds before calling BugTrack.reportPageLoaded(). The span starts at navigation start,
    // but the timeout only starts once the bundle has executed, so allow generous upper headroom for slow CI.
    expect(spanDurationSeconds).toBeGreaterThan(2);
    expect(spanDurationSeconds).toBeLessThan(4);
  },
);
