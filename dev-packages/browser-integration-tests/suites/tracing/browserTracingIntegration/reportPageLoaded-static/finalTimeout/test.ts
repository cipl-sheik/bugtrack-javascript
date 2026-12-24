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
  'final timeout cancels the pageload span even if `enableReportPageLoaded` is true',
  async ({ getLocalTestUrl, page }) => {
    const pageloadEventPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === 'pageload');

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const eventData = envelopeRequestParser(await pageloadEventPromise);

    const traceContextData = eventData.contexts?.trace?.data;
    const initTimestamp = await page.evaluate<number>('window._testInitTimestamp');
    const secondsFromInitToSpanEnd = eventData.timestamp! - initTimestamp;

    expect(traceContextData).toMatchObject({
      [BUGTRACK_ORIGIN]: 'auto.pageload.browser',
      [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: 1,
      [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
      [BUGTRACK_OP]: 'pageload',
      [BUGTRACK_IDLE_SPAN_FINISH_REASON]: 'finalTimeout',
    });

    // The final timeout of 3 seconds starts at `BugTrack.init()`. The span starts earlier, at the time origin.
    // the margins are to account for timing weirdness in CI to avoid flakes
    expect(secondsFromInitToSpanEnd).toBeGreaterThan(2.5);
    expect(secondsFromInitToSpanEnd).toBeLessThan(3.5);
  },
);
