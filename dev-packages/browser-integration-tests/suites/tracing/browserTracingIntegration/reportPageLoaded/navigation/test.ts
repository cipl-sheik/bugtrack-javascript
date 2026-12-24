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
  'starting a navigation span cancels the pageload span even if `enableReportPageLoaded` is true',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');

    await page.goto(url);

    const pageloadSpan = await pageloadSpanPromise;

    const spanDurationSeconds = pageloadSpan.end_timestamp - pageloadSpan.start_timestamp;

    expect(pageloadSpan.attributes).toMatchObject({
      [BUGTRACK_ORIGIN]: { type: 'string', value: 'auto.pageload.browser' },
      [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: expect.objectContaining({ value: 1 }),
      [BUGTRACK_SEGMENT_NAME_SOURCE]: { type: 'string', value: 'url' },
      [BUGTRACK_OP]: { type: 'string', value: 'pageload' },
      [BUGTRACK_IDLE_SPAN_FINISH_REASON]: { type: 'string', value: 'cancelled' },
    });

    // The navigation starts 1s after init, but init itself can run well after the time origin on slow CI machines.
    // Calling `reportPageLoaded()` would only end the span after 2.5s.
    expect(spanDurationSeconds).toBeLessThan(2.5);
  },
);
