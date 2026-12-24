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
  'starting a navigation span cancels the pageload span even if `enableReportPageLoaded` is true',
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
      [BUGTRACK_IDLE_SPAN_FINISH_REASON]: 'cancelled',
    });

    // The navigation starts 1s after init, but init itself can run well after the time origin on slow CI machines.
    // Calling `reportPageLoaded()` would only end the span after 2.5s.
    expect(spanDurationSeconds).toBeLessThan(2.5);
  },
);
