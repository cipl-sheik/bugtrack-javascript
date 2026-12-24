import {
  BUGTRACK_IDLE_SPAN_FINISH_REASON,
  BUGTRACK_SEGMENT_NAME_SOURCE,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE } from '@bugtrack/browser';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'final timeout cancels the pageload span even if `enableReportPageLoaded` is true',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');

    await page.goto(url);

    const pageloadSpan = await pageloadSpanPromise;

    const initTimestamp = await page.evaluate<number>('window._testInitTimestamp');
    const secondsFromInitToSpanEnd = pageloadSpan.end_timestamp - initTimestamp;

    expect(pageloadSpan.attributes).toMatchObject({
      [BUGTRACK_ORIGIN]: { type: 'string', value: 'auto.pageload.browser' },
      [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: expect.objectContaining({ value: 1 }),
      [BUGTRACK_SEGMENT_NAME_SOURCE]: { type: 'string', value: 'url' },
      [BUGTRACK_OP]: { type: 'string', value: 'pageload' },
      [BUGTRACK_IDLE_SPAN_FINISH_REASON]: { type: 'string', value: 'finalTimeout' },
    });

    // The final timeout of 3 seconds starts at `BugTrack.init()`. The span starts earlier, at the time origin.
    // the margins are to account for timing weirdness in CI to avoid flakes
    expect(secondsFromInitToSpanEnd).toBeGreaterThan(2.5);
    expect(secondsFromInitToSpanEnd).toBeLessThan(3.5);
  },
);
